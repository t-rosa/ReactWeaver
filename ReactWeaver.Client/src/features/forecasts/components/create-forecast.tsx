import { Button } from "#src/components/ui/button.tsx";
import { Calendar } from "#src/components/ui/calendar.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#src/components/ui/dialog.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "#src/components/ui/field.tsx";
import { Input } from "#src/components/ui/input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "#src/components/ui/popover.tsx";
import { Spinner } from "#src/components/ui/spinner.tsx";
import { Textarea } from "#src/components/ui/textarea.tsx";
import { toast } from "#src/components/ui/toast.tsx";
import { getDateLocale } from "#src/features/forecasts/utils/get-date-locale.ts";
import { CreateForecastFormSchema } from "#src/features/forecasts/utils/forecast-form-schema.ts";
import {
  getGetWeatherForecastsQueryKey,
  useCreateWeatherForecast,
} from "#src/lib/api/endpoints/index.ts";
import type { CreateWeatherForecastRequest } from "#src/lib/api/models/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, PlusIcon } from "@phosphor-icons/react";
import { format, formatISO, parseISO } from "date-fns";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";

export function CreateForecast() {
  const [open, setOpen] = React.useState(false);
  const maxDate = React.useMemo(() => new Date(), []);
  const minDate = React.useMemo(() => new Date("1900-01-01"), []);

  const form = useForm<CreateWeatherForecastRequest>({
    resolver: zodResolver(CreateForecastFormSchema),
    defaultValues: {
      date: formatISO(maxDate, { representation: "date" }),
      temperatureC: 0,
      summary: "",
    },
  });

  const createForecast = useCreateWeatherForecast({
    mutation: {
      onError(error) {
        toast.add({ type: "error", title: m.common_error_occurred() });
        form.setError("root", {
          message: error.response?.data.detail ?? m.common_error_occurred(),
        });
      },
      onSuccess() {
        setOpen(!open);
        form.reset();
      },
      meta: {
        invalidatesQuery: getGetWeatherForecastsQueryKey(),
      },
    },
  });

  function onSubmit(values: CreateWeatherForecastRequest) {
    createForecast.mutate({
      data: {
        temperatureC: values.temperatureC,
        date: values.date,
        summary: values.summary,
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon /> {m.forecasts_add()}
      </DialogTrigger>
      <DialogContent render={<form onSubmit={form.handleSubmit(onSubmit)} />}>
        <DialogHeader>
          <DialogTitle>{m.forecasts_add()}</DialogTitle>
          <DialogDescription>{m.forecasts_add_description()}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Controller
            control={form.control}
            name="date"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>{m.common_date()}</FieldLabel>
                <Popover>
                  <PopoverTrigger id={field.name} render={<Button variant="outline" />}>
                    {field.value ? (
                      format(parseISO(field.value), "P", { locale: getDateLocale() })
                    ) : (
                      <span>{m.placeholder_pick_date()}</span>
                    )}
                    <CalendarIcon className="ml-auto size-4 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent align="start">
                    <Calendar
                      mode="single"
                      selected={parseISO(field.value)}
                      onSelect={(date) => {
                        if (date) {
                          field.onChange(formatISO(date, { representation: "date" }));
                        }
                      }}
                      disabled={(date) => date > maxDate || date < minDate}
                      captionLayout="dropdown"
                    />
                  </PopoverContent>
                </Popover>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="temperatureC"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>{m.common_temperature()}</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  type="number"
                  value={Number(field.value)}
                  onChange={(value) => field.onChange(value)}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="summary"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>{m.common_summary()}</FieldLabel>
                <Textarea
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  value={String(field.value)}
                  placeholder={m.placeholder_summary()}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {form.formState.errors?.root && <FieldError errors={[form.formState.errors.root]} />}
        </FieldGroup>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {m.common_cancel()}
          </DialogClose>
          <Button type="submit" disabled={createForecast.isPending}>
            {createForecast.isPending ? m.common_submitting() : m.common_submit()}
            {createForecast.isPending && <Spinner />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
