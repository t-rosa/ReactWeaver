import {
  CreateWeatherForecastBody,
  UpdateWeatherForecastBody,
} from "#src/lib/api/zod/weather-forecasts/weather-forecasts.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";

// The generated schemas only check that temperatureC is an integer; the server
// also requires InclusiveBetween(-100, 100), which OpenAPI does not carry.
function withTemperatureRange<
  T extends typeof CreateWeatherForecastBody | typeof UpdateWeatherForecastBody,
>(schema: T) {
  return schema.extend({
    temperatureC: schema.shape.temperatureC.refine((value) => Math.abs(Number(value)) <= 100, {
      error: () => m.forecasts_temperature_range(),
    }),
  });
}

export const CreateForecastFormSchema = withTemperatureRange(CreateWeatherForecastBody);
export const UpdateForecastFormSchema = withTemperatureRange(UpdateWeatherForecastBody);
