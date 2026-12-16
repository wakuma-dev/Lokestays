import * as React from "react";
import { cn } from "cn";
import {
  DayPicker,
  type DayButton,
  type Locale,
} from "react-day-picker";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
} from "lucide-react";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar w-full bg-white p-2 [--cell-size:36px]",
        className
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString(locale?.code, { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: "w-full bg-white",
        months: cn(
          "relative flex w-full flex-col gap-6 bg-white md:flex-row md:gap-8"
        ),
         month: cn(
          "relative flex min-w-0 flex-1 flex-col gap-4 bg-white"
        ),

        nav: cn(
          "absolute inset-x-0 top-0 z-20 flex h-9 items-center justify-between bg-transparent"
        ),

        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-white p-0 shadow-none hover:bg-white hover:text-black aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
        ),

        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-white p-0 shadow-none hover:bg-white hover:text-black aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
        ),

        month_caption: cn(
          "relative flex h-9 w-full items-center justify-center  bg-white px-10"
        ),

        dropdowns: cn(
          "flex h-9 w-full items-center justify-center gap-1.5 bg-white text-sm font-medium"
        ),

        dropdown_root: cn("relative rounded-md bg-white"),

        dropdown: cn("absolute inset-0 bg-white opacity-0"),

        caption_label: cn(
          "text-sm font-semibold text-black select-none"
        ),

        month_grid: cn("w-full table-fixed border-collapse bg-white"),

        weekdays: cn(
          "grid w-full grid-cols-7 bg-white"
        ),

        weekday: cn(
          "flex h-9 w-full items-center justify-center bg-white text-xs font-medium text-muted-foreground select-none"
        ),

        week: cn(
          "grid w-full grid-cols-7 bg-white"
        ),

        week_number_header: cn(
          "w-9 bg-white select-none"
        ),

        week_number: cn(
          "flex w-9 items-center justify-center bg-white text-xs text-muted-foreground select-none"
        ),

        day: cn(
          "flex h-9 w-full items-center justify-center rounded-full bg-white p-0 text-center"
        ),

        range_start: cn("rounded-full bg-transparent"),

        range_middle: cn("rounded-full bg-transparent"),

        range_end: cn("rounded-full bg-transparent"),

        today: cn("rounded-full bg-white text-black"),

        outside: cn(
          "bg-white text-muted-foreground"
        ),

        disabled: cn(
          "bg-white text-muted-foreground opacity-40"
        ),

        hidden: cn("invisible"),

        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...rootProps }) => (
          <div
            data-slot="calendar"
            ref={rootRef}
            className={cn("w-full bg-white", className)}
            {...rootProps}
          />
        ),

        Chevron: ({ className, orientation, ...chevronProps }) => {
          if (orientation === "left") {
            return (
              <ChevronLeftIcon
                className={cn("size-4", className)}
                {...chevronProps}
              />
            );
          }

          if (orientation === "right") {
            return (
              <ChevronRightIcon
                className={cn("size-4", className)}
                {...chevronProps}
              />
            );
          }

          return (
            <ChevronDownIcon
              className={cn("size-4", className)}
              {...chevronProps}
            />
          );
        },

        DayButton: (dayProps) => (
          <CalendarDayButton locale={locale} {...dayProps} />
        ),

        WeekNumber: ({ children, ...weekProps }) => (
          <td {...weekProps}>
            <div className="flex size-9 items-center justify-center bg-white text-center">
              {children}
            </div>
          </td>
        ),

        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & {
  locale?: Partial<Locale>;
}) {
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (modifiers.focused) {
      ref.current?.focus();
    }
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        `
          !flex !size-9 !h-9 !w-9
          !min-w-0 !shrink-0
          !items-center !justify-center
          !rounded-full !border !border-transparent
          !bg-white !p-0 !shadow-none
          text-sm font-normal text-black

          hover:!border-black hover:!bg-white hover:!text-black

          focus-visible:!border-black
          focus-visible:!outline-none
          focus-visible:!ring-2
          focus-visible:!ring-black

          data-[range-start=true]:!rounded-full
          data-[range-start=true]:!border-black
          data-[range-start=true]:!bg-black
          data-[range-start=true]:!text-white

          data-[range-middle=true]:!rounded-full
          data-[range-middle=true]:!border-black
          data-[range-middle=true]:!bg-black
          data-[range-middle=true]:!text-white

          data-[range-end=true]:!rounded-full
          data-[range-end=true]:!border-black
          data-[range-end=true]:!bg-black
          data-[range-end=true]:!text-white

          data-[selected-single=true]:!rounded-full
          data-[selected-single=true]:!bg-black
          data-[selected-single=true]:!text-white

          disabled:!cursor-not-allowed
          disabled:!opacity-40
          disabled:hover:!border-transparent
          disabled:hover:!bg-white

          [&>span]:text-xs
        `,
        className
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };