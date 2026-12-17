/**
 * This oracle owns what the forecast dialogs send: the request that
 * `CreateForecast` and `UpdateForecast` put on the wire when a user submits,
 * checked at the axios adapter, and the day their date button shows. It owns
 * both components and the `CreateWeatherForecastBody` and
 * `UpdateWeatherForecastBody` schemas that gate them.
 *
 * ```tsx
 * <CreateForecast />  pick 2024-03-10, type 25, submit // â†’ POST { date: "2024-03-10", temperatureC: 25 }
 * <UpdateForecast forecast={f} />  submit untouched     // â†’ PUT /api/weather-forecasts/{f.id} with f's date, temperature, summary
 * <CreateForecast />  type 101, submit                  // â†’ no request
 * date button after picking 2024-03-10, any time zone   // â†’ 03/10/2024
 * ```
 *
 * Why does a user in New York who never touches the date see yesterday, and
 * why can nobody save an edit to a temperature without re-picking the day?
 * A forecast date is a calendar day, `YYYY-MM-DD`, with no time and no zone:
 * the server binds it to a `DateOnly`. A `Date`, a timestamp, or
 * `toISOString()` carries an instant, and turning an instant back into a day
 * depends on the zone that reads it.
 *
 * Three parts decide the outcome. The starting day is what the form holds
 * before the user picks: today, in the user's zone, for a new forecast; the
 * forecast's own day for an edit. The gate is the schema the form validates
 * with; it must let through exactly what the server's rules accept. The
 * button is the only place the form shows the day it holds.
 *
 * Nothing the server rejects is sent: for every combination of day,
 * temperature, and summary a user enters, a request leaves only when the
 * temperature is a whole number from -100 to 100 (the server's
 * `InclusiveBetween(-100, 100)` on an `int`). Nothing the server accepts is
 * blocked: for every such combination, including the starting values left
 * untouched, submitting sends the request and nothing throws. What is sent is
 * what the user chose: the picked day or the starting day, the typed whole
 * number (as a number or its plain decimal string, both of which the API
 * contract allows), and the typed summary. The button shows the day that
 * will be sent, as `MM/DD/YYYY` in every zone.
 *
 * The model reads only the history: the zone and the clock give today's day
 * through `Intl`, independent of date-fns and of the components. The
 * histories vary the form, the zone (east and west of UTC, half-hour
 * offsets, UTC+14), the clock (including hours where the local day and the
 * UTC day differ), the picked day (including the day already selected,
 * which the calendar unselects), the typed temperature (inside, at, and
 * outside the bounds, beyond `int32`, fractions, cleared), and the summary.
 * The driver renders the real dialogs in jsdom with the clock and zone set,
 * picks with the calendar's own year and month dropdowns and day cells,
 * types into the inputs, clicks Submit, and records every request the
 * adapter receives and the button's text. The check compares those with the
 * model after the submit settles.
 *
 * Limits: days before the calendar's year dropdown (100 years back) and
 * before 1900-01-02 are not picked, because which past and future days a
 * forecast may have is not decided; the server does not limit them, the
 * picker allows 1900 through today (east of UTC, from 1900-01-02). Summaries are at most 100 printable ASCII characters, because the
 * database column holds 100 and what longer summaries should do is not
 * decided. Typed temperatures are plain decimal integers, fractions, and the
 * empty field; exponent forms, leading zeros, and `-0` are not typed. An
 * edited forecast always has a summary. The calendar's selected cell is not
 * observed, only the button. Only the English locale runs.
 */
import { AXIOS_INSTANCE } from "#src/lib/api/mutator/custom-instance.ts";
import {
  differs,
  oracleProperty,
  pass,
  violation,
  type Calibration,
  type Observation,
  type Verdict,
} from "@tanstack/oracles";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import fc from "fast-check";
import { vi } from "vitest";

// ---------------------------------------------------------------------------
// Histories
// ---------------------------------------------------------------------------

/** Zones west of UTC, where reading a `YYYY-MM-DD` as UTC midnight lands on the day before. */
const WEST_OF_UTC = ["America/New_York", "America/Los_Angeles", "Pacific/Honolulu"] as const;
const TIME_ZONES = [
  "UTC",
  "Europe/Paris",
  "Asia/Kolkata",
  "Pacific/Auckland",
  "Pacific/Kiritimati",
  ...WEST_OF_UTC,
] as const;
type TimeZone = (typeof TIME_ZONES)[number];

const DAY_MS = 86_400_000;
const NOW_MIN = Date.UTC(1990, 0, 1);
const NOW_MAX = Date.UTC(2035, 11, 30);
/** How far back a pick may go: inside the calendar's year dropdown (see limits). */
const PICK_MAX_DAYS_BACK = 99 * 365;
const FIRST_PICKABLE_DAY = "1900-01-02";
const FORECAST_DAY_ZERO = Date.UTC(1950, 0, 1);
const FORECAST_DAYS = 150 * 365;
const FORECAST_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

interface History {
  form: "create" | "update";
  timeZone: TimeZone;
  /** The user's clock, in epoch milliseconds. */
  now: number;
  /** The edited forecast (read only by the update form): its day as days after 1950-01-01. */
  forecast: { day: number; temperatureC: number; summary: string };
  /** Days before the user's today to pick in the calendar, or null to leave the starting day. */
  pick: number | null;
  /** Text typed into the temperature field, or null to leave it. */
  temperature: string | null;
  /** Text typed into the summary field, or null to leave it. */
  summary: string | null;
}

const WHOLE = /^-?(?:0|[1-9]\d*)$/;

function unmapWhole(value: unknown): number {
  if (typeof value !== "string" || !WHOLE.test(value)) throw new Error("not a typed whole number");
  const n = Number(value);
  if (n < -150 || n > 150) throw new Error("outside the typed whole-number range");
  return n;
}

function unmapHalf(value: unknown): number {
  const match = typeof value === "string" ? /^(-?(?:0|[1-9]\d*))\.5$/.exec(value) : null;
  if (!match?.[1]) throw new Error("not a typed fraction");
  return unmapWhole(match[1]);
}

/** What a user can type into the temperature field. */
const typedTemperature = fc.oneof(
  fc.integer({ min: -150, max: 150 }).map(String, unmapWhole),
  fc.constantFrom(
    "-2147483649",
    "-2147483648",
    "2147483647",
    "2147483648",
    "100000000000000000000",
  ),
  fc.integer({ min: -150, max: 150 }).map((n) => `${n}.5`, unmapHalf),
  fc.constant(""),
);

const summaryText = fc.string({ unit: "grapheme-ascii", maxLength: 100 });

const historyArbitrary: fc.Arbitrary<History> = fc.record({
  form: fc.constantFrom("create", "update"),
  timeZone: fc.constantFrom(...TIME_ZONES),
  now: fc.integer({ min: NOW_MIN, max: NOW_MAX }),
  forecast: fc.record({
    day: fc.integer({ min: 0, max: FORECAST_DAYS }),
    temperatureC: fc.integer({ min: -100, max: 100 }),
    summary: summaryText,
  }),
  pick: fc.option(fc.integer({ min: 0, max: PICK_MAX_DAYS_BACK }), { nil: null }),
  temperature: fc.option(typedTemperature, { nil: null }),
  summary: fc.option(summaryText, { nil: null }),
});

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

interface Plan extends History {
  /** The user's calendar day at `now` in `timeZone`. */
  today: string;
  /** The edited forecast's day. */
  forecastDate: string;
  /** The day the user picks, or null. */
  picked: string | null;
}

/** A calendar day in a zone, read with `Intl` so the model shares nothing with date-fns. */
function dayIn(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function addDays(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return utcDay(Date.UTC(y, m - 1, d) + days * DAY_MS);
}

function resolve(history: History): Plan {
  const today = dayIn(history.now, history.timeZone);
  const pickedBack = history.pick === null ? null : addDays(today, -history.pick);
  return {
    ...history,
    today,
    forecastDate: utcDay(FORECAST_DAY_ZERO + history.forecast.day * DAY_MS),
    // The calendar disables days before `new Date("1900-01-01")`, a UTC instant, so east of UTC
    // 1900-01-01 itself is disabled; whether it should be is the undecided date range.
    picked:
      pickedBack === null
        ? null
        : pickedBack < FIRST_PICKABLE_DAY
          ? FIRST_PICKABLE_DAY
          : pickedBack,
  };
}

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

interface Expected {
  /** Whether the server's rules accept the values the form holds at submit. */
  serverAccepts: boolean;
  /** The one request owed when the server accepts. */
  request: SentRequest;
  /** What the date button shows when the dialog opens, and after the pick. */
  shownOpen: string;
  shownPicked: string | null;
}

interface SentRequest {
  method: string;
  url: string;
  body: { date: string; temperatureC: number | null; summary: string };
}

/** `MM/DD/YYYY`, the English short date the button shows. */
function shown(day: string): string {
  const [y, m, d] = day.split("-");
  return `${m}/${d}/${y}`;
}

function model(plan: Plan): Expected {
  const create = plan.form === "create";
  // The starting day: today in the user's zone for a new forecast, the forecast's own day for an edit.
  const startingDay = create ? plan.today : plan.forecastDate;
  const date = plan.picked ?? startingDay;
  const temperatureText = plan.temperature ?? String(create ? 0 : plan.forecast.temperatureC);
  // The server binds an `int` and validates InclusiveBetween(-100, 100).
  const temperatureC = WHOLE.test(temperatureText) ? Number(temperatureText) : null;
  const serverAccepts = temperatureC !== null && temperatureC >= -100 && temperatureC <= 100;
  const summary = plan.summary ?? (create ? "" : plan.forecast.summary);
  return {
    serverAccepts,
    request: {
      method: create ? "post" : "put",
      url: create ? "/api/weather-forecasts" : `/api/weather-forecasts/${FORECAST_ID}`,
      body: { date, temperatureC, summary },
    },
    shownOpen: shown(startingDay),
    shownPicked: plan.picked === null ? null : shown(plan.picked),
  };
}

// ---------------------------------------------------------------------------
// Driver
// ---------------------------------------------------------------------------

const SETTLE_TURNS = 200;

async function turn(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function until<T>(what: string, find: () => T | null | undefined): Promise<T> {
  for (let i = 0; i < SETTLE_TURNS; i++) {
    const found = find();
    if (found !== null && found !== undefined) return found;
    await turn();
  }
  throw new Error(`driver: ${what} did not appear within ${SETTLE_TURNS} turns`);
}

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function buttonNamed(name: RegExp): HTMLButtonElement | undefined {
  return [...document.querySelectorAll("button")].find((b) => name.test(b.textContent ?? ""));
}

function selectLabelled(label: string): HTMLSelectElement | null {
  return document.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`);
}

async function pickDay(day: string): Promise<void> {
  const [y, m] = day.split("-").map(Number) as [number, number, number];
  fireEvent.click(await until("the date button", () => byId("date")));
  const years = await until("the year dropdown", () => selectLabelled("Choose the Year"));
  if (![...years.options].some((o) => o.value === String(y)))
    throw new Error(`driver: the year dropdown has no ${y}`);
  fireEvent.change(years, { target: { value: String(y) } });
  const months = await until("the month dropdown", () => selectLabelled("Choose the Month"));
  fireEvent.change(months, { target: { value: String(m - 1) } });
  const cell = await until(`the day cell ${day}`, () =>
    document.querySelector<HTMLButtonElement>(`[data-day="${day}"] button`),
  );
  fireEvent.click(cell);
  await turn();
}

/** The edit dialog stays open for the whole history; closing it is not part of these laws. */
function ignoreOpenChange(): void {
  return undefined;
}

async function driver(plan: Plan, observe: (checkpoint: string, value: unknown) => void) {
  const previousZone = process.env.TZ;
  const previousAdapter = AXIOS_INSTANCE.defaults.adapter;
  const requests: SentRequest[] = [];
  // React reports an error thrown in an event handler to window, not to the code that dispatched it.
  const reported: string[] = [];
  const onError = (event: ErrorEvent) => {
    event.preventDefault();
    reported.push(event.message);
  };
  window.addEventListener("error", onError);
  process.env.TZ = plan.timeZone;
  vi.useFakeTimers({ toFake: ["Date"], now: plan.now });
  AXIOS_INSTANCE.defaults.adapter = async (config) => {
    requests.push({
      method: String(config.method),
      url: String(config.url),
      body: JSON.parse(String(config.data)),
    });
    return {
      data: {},
      status: plan.form === "create" ? 201 : 204,
      statusText: "",
      headers: {},
      config,
    };
  };
  try {
    // Imported here, so a module that throws while it loads is recorded as the form throwing.
    const { CreateForecast } =
      await import("#src/features/forecasts/components/create-forecast.tsx");
    const { UpdateForecast } =
      await import("#src/features/forecasts/components/update-forecast.tsx");
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        {plan.form === "create" ? (
          <CreateForecast />
        ) : (
          <UpdateForecast
            open
            setOpen={ignoreOpenChange}
            forecast={{
              id: FORECAST_ID,
              date: plan.forecastDate,
              temperatureC: plan.forecast.temperatureC,
              summary: plan.forecast.summary,
            }}
          />
        )}
      </QueryClientProvider>,
    );
    if (plan.form === "create")
      fireEvent.click(await until("the add button", () => buttonNamed(/add forecast/i)));

    observe("shown-open", (await until("the date button", () => byId("date"))).textContent);
    if (plan.picked !== null) {
      await pickDay(plan.picked);
      observe("shown-picked", byId("date")?.textContent ?? null);
    }
    if (plan.temperature !== null)
      fireEvent.change(await until("the temperature field", () => byId("temperatureC")), {
        target: { value: plan.temperature },
      });
    if (plan.summary !== null)
      fireEvent.change(await until("the summary field", () => byId("summary")), {
        target: { value: plan.summary },
      });

    fireEvent.click(
      await until("the submit button", () =>
        document.querySelector<HTMLButtonElement>('button[type="submit"]'),
      ),
    );
    // Settled: a request reached the adapter, or a field shows its error.
    for (let i = 0; i < SETTLE_TURNS; i++) {
      if (requests.length > 0 || document.querySelector('[data-slot="field-error"]')) break;
      await turn();
    }
    await turn();
    if (reported.length > 0) throw new Error(reported.join("; "));
    observe(
      "requests",
      requests.map((r) => ({ ...r, body: { ...r.body } })),
    );
  } catch (error) {
    observe("error", error instanceof Error ? error.message : String(error));
  } finally {
    window.removeEventListener("error", onError);
    cleanup();
    vi.useRealTimers();
    AXIOS_INSTANCE.defaults.adapter = previousAdapter;
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
}

// ---------------------------------------------------------------------------
// Check
// ---------------------------------------------------------------------------

const L1 = "nothing the server rejects is sent";
const L2 = "nothing the server accepts is blocked";
const L3 = "what is sent is what the user chose";
const L4 = "the button shows the day that will be sent";

function observed(trace: readonly Observation[], checkpoint: string): unknown {
  return trace.find((o) => o.checkpoint === checkpoint)?.value;
}

function sentRequests(trace: readonly Observation[]): SentRequest[] {
  return (observed(trace, "requests") as SentRequest[] | undefined) ?? [];
}

/** The driver's error is production's crash or a step the form never offered: no law holds through it. */
function threw(trace: readonly Observation[], law: string): Verdict | undefined {
  const error = observed(trace, "error");
  return error === undefined
    ? undefined
    : violation("error", `the form threw: ${String(error)}`, law);
}

/** The API contract types `temperatureC` as `number | string` matching `^-?(?:0|[1-9]\d*)$`: both spell the same whole number. */
function asWhole(value: unknown): unknown {
  return typeof value === "string" && WHOLE.test(value) ? Number(value) : value;
}

const checks: Record<
  string,
  (plan: Plan, trace: readonly Observation[], expected: Expected) => Verdict
> = {
  [L1]: (_plan, trace, expected) => {
    const sent = sentRequests(trace);
    return (
      threw(trace, L1) ??
      (expected.serverAccepts || sent.length === 0
        ? pass
        : violation("requests", "the form sent values the server rejects", L1, {
            actual: sent,
            expected: [],
          }))
    );
  },
  [L2]: (_plan, trace, expected) => {
    const sent = sentRequests(trace);
    return (
      threw(trace, L2) ??
      (!expected.serverAccepts || sent.length > 0
        ? pass
        : violation("requests", "the form blocked values the server accepts", L2, {
            actual: sent,
            expected: [expected.request],
          }))
    );
  },
  [L3]: (_plan, trace, expected) => {
    const sent = sentRequests(trace);
    if (!expected.serverAccepts || sent.length === 0) return threw(trace, L3) ?? pass;
    const normalized = sent.map((r) => ({
      ...r,
      body: { ...r.body, temperatureC: asWhole(r.body.temperatureC) },
    }));
    return threw(trace, L3) ?? differs("requests", L3, normalized, [expected.request]) ?? pass;
  },
  [L4]: (_plan, trace, expected) =>
    threw(trace, L4) ??
    differs("shown-open", L4, observed(trace, "shown-open"), expected.shownOpen) ??
    differs("shown-picked", L4, observed(trace, "shown-picked") ?? null, expected.shownPicked) ??
    pass,
};

// ---------------------------------------------------------------------------
// Reach
// ---------------------------------------------------------------------------

function reached(plan: Plan): string[] {
  const states: string[] = [plan.form === "create" ? "create form" : "update form"];
  const temperatureText = plan.temperature ?? "";
  const n = WHOLE.test(temperatureText) ? Number(temperatureText) : null;
  if (plan.picked === null) states.push("starting day submitted");
  if (
    plan.picked !== null &&
    plan.picked === (plan.form === "create" ? plan.today : plan.forecastDate)
  )
    states.push("selected day re-picked");
  if (plan.picked !== null && (WEST_OF_UTC as readonly string[]).includes(plan.timeZone))
    states.push("day picked west of UTC");
  if (plan.today !== utcDay(plan.now)) states.push("local day differs from UTC day");
  if (n !== null && (n > 100 || n < -100)) states.push("temperature outside -100..100");
  if (n === 100 || n === -100) states.push("temperature at a bound");
  if (n !== null && (n > 2147483647 || n < -2147483648)) states.push("temperature beyond int32");
  if (plan.temperature !== null && n === null) states.push("temperature not a whole number");
  if (plan.summary !== null) states.push("summary typed");
  return states;
}

const STATES = [
  "starting day submitted",
  "day picked west of UTC",
  "local day differs from UTC day",
  "temperature outside -100..100",
  "temperature at a bound",
  "temperature beyond int32",
  "temperature not a whole number",
  "selected day re-picked",
] as const;

const constructed = [
  {
    name: "create, submitted untouched",
    enters: ["starting day submitted"],
    build: (g: History): History => ({ ...g, form: "create", pick: null, temperature: null }),
  },
  {
    name: "update, submitted untouched",
    enters: ["starting day submitted"],
    build: (g: History): History => ({
      ...g,
      form: "update",
      pick: null,
      temperature: null,
      summary: null,
    }),
  },
  {
    name: "day picked in New York",
    enters: ["day picked west of UTC"],
    build: (g: History): History => ({
      ...g,
      timeZone: "America/New_York",
      pick: g.pick ?? 30,
      temperature: "25",
    }),
  },
  {
    name: "Auckland afternoon of the next UTC day",
    enters: ["local day differs from UTC day", "starting day submitted"],
    build: (g: History): History => ({
      ...g,
      form: "create",
      timeZone: "Pacific/Auckland",
      now: Math.floor(g.now / DAY_MS) * DAY_MS + 13 * 3_600_000,
      pick: null,
      temperature: "12",
    }),
  },
  {
    name: "today re-picked in the create form",
    enters: ["selected day re-picked"],
    build: (g: History): History => ({ ...g, form: "create", pick: 0, temperature: "25" }),
  },
  {
    name: "the forecast's own day re-picked in the update form",
    enters: ["selected day re-picked"],
    build: (g: History): History => {
      const today = dayIn(g.now, g.timeZone);
      const [y, m, d] = addDays(today, -10).split("-").map(Number) as [number, number, number];
      return {
        ...g,
        form: "update",
        forecast: {
          ...g.forecast,
          day: Math.round((Date.UTC(y, m - 1, d) - FORECAST_DAY_ZERO) / DAY_MS),
        },
        pick: 10,
        temperature: "25",
      };
    },
  },
  {
    name: "temperature 101",
    enters: ["temperature outside -100..100"],
    build: (g: History): History => ({ ...g, temperature: "101" }),
  },
  {
    name: "temperature -100",
    enters: ["temperature at a bound"],
    build: (g: History): History => ({ ...g, pick: g.pick ?? 1, temperature: "-100" }),
  },
  {
    name: "temperature 2147483648",
    enters: ["temperature beyond int32", "temperature outside -100..100"],
    build: (g: History): History => ({ ...g, temperature: "2147483648" }),
  },
  {
    name: "temperature 1.5",
    enters: ["temperature not a whole number"],
    build: (g: History): History => ({ ...g, temperature: "1.5" }),
  },
  {
    name: "temperature cleared",
    enters: ["temperature not a whole number"],
    build: (g: History): History => ({ ...g, temperature: "" }),
  },
];

// ---------------------------------------------------------------------------
// Laws
// ---------------------------------------------------------------------------

const AUTHORITY_SERVER =
  'ReactWeaver.Server/Modules/WeatherForecasts/DTOs/CreateWeatherForecastRequest.cs and UpdateWeatherForecastRequest.cs: `DateOnly Date`, `int TemperatureC`, `.InclusiveBetween(-100, 100)` "The forecast temperature must be between -100 and 100."';
const DECISION = "Decision by Toma Rosa (GitHub t-rosa), 2026-12-05";
const LIMITS =
  "Picks stay within the calendar's year dropdown; summaries are at most 100 printable ASCII characters; typed temperatures are plain integers, .5 fractions, or empty; an edited forecast always has a summary; English locale only.";

function lawProperty(
  id: string,
  law: string,
  statement: string,
  authority: string,
  calibrations: readonly Calibration<History, Plan>[],
) {
  const check = checks[law]!;
  oracleProperty({
    id,
    owns: [
      "src/features/forecasts/components/create-forecast.tsx#CreateForecast",
      "src/features/forecasts/components/update-forecast.tsx#UpdateForecast",
      "src/features/forecasts/utils/forecast-form-schema.ts",
      "src/lib/api/zod.ts#CreateWeatherForecastBody",
      "src/lib/api/zod.ts#UpdateWeatherForecastBody",
    ],
    law: { statement, authority, limits: LIMITS },
    histories: {
      arbitrary: historyArbitrary,
      states: STATES,
      measured: ["create form", "update form", "summary typed"],
      runs: 10,
      fixedSeeds: [20261205],
      bases: 1,
      constructed,
    },
    resolve,
    model: (plan) => model(plan),
    reached: (plan) => reached(plan),
    driver,
    check: (plan, trace, expected) => check(plan, trace, expected),
    calibrations,
  });
}

function replace(trace: readonly Observation[], checkpoint: string, value: unknown): Observation[] {
  return trace.map((o) => (o.checkpoint === checkpoint ? { checkpoint, value } : o));
}

lawProperty(
  "forecast-forms/nothing-rejected-is-sent",
  L1,
  "For every day, temperature, and summary a user enters in CreateForecast or UpdateForecast, a request is sent only when the server's rules accept them: a whole-number temperature from -100 to 100.",
  `${AUTHORITY_SERVER}. ${DECISION}: the client enforces the server's temperature rule.`,
  [
    {
      name: "a 101 temperature reaches the server",
      law: L1,
      history: { constructed: "temperature 101" },
      corrupt: (trace, plan) =>
        replace(trace, "requests", [
          { ...model(plan).request, body: { ...model(plan).request.body, temperatureC: "101" } },
        ]),
    },
  ],
);

lawProperty(
  "forecast-forms/nothing-accepted-is-blocked",
  L2,
  "For every day, temperature, and summary the server's rules accept, including the starting values left untouched (today in the user's zone for a new forecast, the forecast's own values for an edit), submitting sends the request and nothing throws.",
  `${AUTHORITY_SERVER}. ${DECISION}: a form that rejects its own starting date is a bug.`,
  [
    {
      name: "an untouched create form is blocked",
      law: L2,
      history: { constructed: "create, submitted untouched" },
      corrupt: (trace) => replace(trace, "requests", []),
    },
  ],
);

lawProperty(
  "forecast-forms/sent-is-chosen",
  L3,
  "For every submit the server accepts, exactly one request is sent to the form's endpoint, carrying the picked day (or the starting day), the typed whole-number temperature (as a number or its plain decimal string), and the typed summary.",
  `${AUTHORITY_SERVER}; ReactWeaver.Client/src/lib/api/models/createWeatherForecastRequest.ts types temperatureC as number | string with @pattern ^-?(?:0|[1-9]\\d*)$. ${DECISION}.`,
  [
    {
      name: "an edit sends the day before",
      law: L3,
      history: { constructed: "update, submitted untouched" },
      corrupt: (trace, plan) => {
        const request = model(plan).request;
        return replace(trace, "requests", [
          { ...request, body: { ...request.body, date: addDays(request.body.date, -1) } },
        ]);
      },
    },
  ],
);

lawProperty(
  "forecast-forms/button-shows-sent-day",
  L4,
  "For every time zone, clock, and day, the date button shows, as MM/DD/YYYY, the same calendar day the form would send: the starting day when the dialog opens, the picked day after a pick.",
  `${DECISION}: the date button showing the previous day west of UTC is a bug; the button is the form's only display of the day it holds.`,
  [
    {
      name: "New York sees the day before",
      law: L4,
      history: { constructed: "day picked in New York" },
      corrupt: (trace, plan) => {
        const picked = plan.picked;
        return picked === null
          ? undefined
          : replace(trace, "shown-picked", shown(addDays(picked, -1)));
      },
    },
  ],
);
