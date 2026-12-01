import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface BookingCardProps {
  pricePerNight: number;
  guestCapacity: number;
}

interface BookingDates {
  checkIn: Date | null;
  checkOut: Date | null;
}

type ActiveDateField = "checkIn" | "checkOut";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function normalizeDate(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
}

function formatDate(date: Date | null): string {
  if (!date) return "Add date";

  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
}

function formatLongDate(date: Date | null): string {
  if (!date) return "";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isSameDay(
  first: Date | null,
  second: Date | null,
): boolean {
  if (!first || !second) return false;

  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function isBetween(
  date: Date,
  start: Date | null,
  end: Date | null,
): boolean {
  if (!start || !end) return false;

  const timestamp = normalizeDate(date).getTime();

  return (
    timestamp > start.getTime() &&
    timestamp < end.getTime()
  );
}

function getCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0,
  ).getDate();

  const days: (Date | null)[] = [];

  for (let index = 0; index < firstDay; index++) {
    days.push(null);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    days.push(new Date(year, monthIndex, day));
  }

  return days;
}

export default function BookingCard({
  pricePerNight,
  guestCapacity,
}: BookingCardProps) {
  const today = normalizeDate(new Date());

  const [dates, setDates] = useState<BookingDates>({
    checkIn: null,
    checkOut: null,
  });

  const [activeDateField, setActiveDateField] =
    useState<ActiveDateField>("checkIn");

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isGuestsOpen, setIsGuestsOpen] = useState(false);

  const [visibleMonth, setVisibleMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const [adults, setAdults] = useState(1);
  const [pets, setPets] = useState(0);

  const nights =
    dates.checkIn && dates.checkOut
      ? Math.round(
          (dates.checkOut.getTime() -
            dates.checkIn.getTime()) /
            86_400_000,
        )
      : 0;

  const safeCapacity = Math.max(1, guestCapacity);

  function openCalendar(field: ActiveDateField) {
    setActiveDateField(field);
    setIsCalendarOpen(true);
    setIsGuestsOpen(false);
  }

  function handleDateSelect(date: Date) {
    const selectedDate = normalizeDate(date);

    if (selectedDate < today) return;

    if (
      activeDateField === "checkIn" ||
      !dates.checkIn ||
      selectedDate <= dates.checkIn
    ) {
      setDates({
        checkIn: selectedDate,
        checkOut: null,
      });

      setActiveDateField("checkOut");
      return;
    }

    setDates({
      checkIn: dates.checkIn,
      checkOut: selectedDate,
    });

    setIsCalendarOpen(false);
  }

  function handleClearDates() {
    setDates({
      checkIn: null,
      checkOut: null,
    });

    setActiveDateField("checkIn");
  }

  function changeMonth(direction: number) {
    setVisibleMonth(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + direction,
          1,
        ),
    );
  }

  function renderMonth(month: Date) {
    const calendarDays = getCalendarDays(month);

    return (
      <div className="min-w-0 flex-1">
        <h3 className="mb-4 text-center text-sm font-semibold text-[#222222]">
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </h3>

        <div className="grid grid-cols-7 gap-y-1">
          {WEEKDAYS.map((weekday, index) => (
            <div
              key={`${weekday}-${index}`}
              className="flex h-8 items-center justify-center text-xs font-medium text-[#717171]"
            >
              {weekday}
            </div>
          ))}

          {calendarDays.map((date, index) => {
            if (!date) {
              return <div key={`empty-${index}`} />;
            }

            const isPast = date < today;
            const isStart = isSameDay(date, dates.checkIn);
            const isEnd = isSameDay(date, dates.checkOut);
            const isSelected = isStart || isEnd;

            const isInRange = isBetween(
              date,
              dates.checkIn,
              dates.checkOut,
            );

            return (
              <button
                key={date.getTime()}
                type="button"
                disabled={isPast}
                onClick={() => handleDateSelect(date)}
                aria-label={date.toLocaleDateString("en-US", {
                  dateStyle: "full",
                })}
                aria-pressed={isSelected}
                className={`
                  relative flex h-9 items-center justify-center
                  rounded-full text-xs font-medium transition-colors
                  ${isPast ? "cursor-not-allowed text-[#d1d1d1]" : "cursor-pointer"}
                  ${isInRange ? "rounded-none bg-[#f7f7f7]" : ""}
                  ${isSelected ? "z-10 bg-[#222222] text-white" : ""}
                  ${!isPast && !isSelected ? "hover:bg-[#f0f0f0]" : ""}
                `}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section className="relative w-full rounded-xl border border-[#ebebeb] bg-white p-3 shadow-[0_1px_8px_rgba(0,0,0,0.07)]">

      {/* Price */}
      <div className="mb-4 flex items-baseline gap-1.5">
        <span className="text-[22px] font-semibold text-[#222222]">
          {pricePerNight.toLocaleString("en-ET")} ETB
        </span>

        <span className="text-xs text-[#717171]">
          per night
        </span>
      </div>

      {/* Check-in and Checkout */}
      <div className="relative">
        <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#b0b0b0]">
          <button
            type="button"
            onClick={() => openCalendar("checkIn")}
            className="min-w-0 border-r border-[#b0b0b0] px-3 py-2 text-left hover:bg-[#f7f7f7]"
          >
            <span className="block text-[10px] font-bold text-[#222222]">
              CHECK-IN
            </span>

            <span className="block truncate text-xs text-[#717171]">
              {formatDate(dates.checkIn)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openCalendar("checkOut")}
            className="min-w-0 px-3 py-2 text-left hover:bg-[#f7f7f7]"
          >
            <span className="block text-[10px] font-bold text-[#222222]">
              CHECKOUT
            </span>

            <span className="block truncate text-xs text-[#717171]">
              {formatDate(dates.checkOut)}
            </span>
          </button>
        </div>

        {/* Calendar */}
        {isCalendarOpen && (
          <div className="fixed left-1/2 top-1/2 z-[100] w-[calc(100vw-24px)] max-w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#ebebeb] bg-white p-4 shadow-xl sm:p-5">

            {/* Header */}
            <div className="mb-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#222222]">
                  {nights > 0
                    ? `${nights} nights`
                    : "Select your dates"}
                </h3>

                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(false)}
                  aria-label="Close calendar"
                  className="rounded-full p-1.5 hover:bg-[#f0f0f0]"
                >
                  <span className="text-lg">×</span>
                </button>
              </div>

              <p className="mt-1 text-xs text-[#717171]">
                {dates.checkIn
                  ? `${formatLongDate(dates.checkIn)}${
                      dates.checkOut
                        ? ` - ${formatLongDate(dates.checkOut)}`
                        : ""
                    }`
                  : "Add your travel dates"}
              </p>
            </div>

            {/* Navigation */}
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                disabled={
                  visibleMonth.getFullYear() ===
                    today.getFullYear() &&
                  visibleMonth.getMonth() === today.getMonth()
                }
                aria-label="Previous month"
                className="rounded-full p-2 hover:bg-[#f0f0f0] disabled:opacity-30"
              >
                <ChevronLeft className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
                className="rounded-full p-2 hover:bg-[#f0f0f0]"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {/* Calendar months */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-7">
              {renderMonth(visibleMonth)}

              <div className="hidden sm:block">
                {renderMonth(
                  new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth() + 1,
                    1,
                  ),
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="mt-4 flex items-center justify-end gap-4 border-t border-[#ebebeb] pt-3">
              <button
                type="button"
                onClick={handleClearDates}
                className="text-xs font-semibold underline"
              >
                Clear dates
              </button>

              <button
                type="button"
                onClick={() => setIsCalendarOpen(false)}
                className="rounded-lg bg-[#222222] px-4 py-2 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Guests */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setIsGuestsOpen((previous) => !previous);
            setIsCalendarOpen(false);
          }}
          aria-expanded={isGuestsOpen}
          className="flex w-full items-center justify-between rounded-b-lg border border-t-0 border-[#b0b0b0] px-3 py-2 text-left hover:bg-[#f7f7f7]"
        >
          <div>
            <span className="block text-[10px] font-bold text-[#222222]">
              GUESTS
            </span>

            <span className="text-xs text-[#222222]">
              {adults} {adults === 1 ? "guest" : "guests"}
              {pets > 0 && `, ${pets} pets`}
            </span>
          </div>

          {isGuestsOpen ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </button>

        {/* Guests popup */}
        {isGuestsOpen && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-[#ebebeb] bg-white p-3 shadow-lg">

            {/* Adults */}
            <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
              <div>
                <h4 className="text-xs font-semibold">
                  Adults
                </h4>

                <p className="text-[11px] text-[#717171]">
                  Age 13+
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={adults <= 1}
                  onClick={() =>
                    setAdults((value) => Math.max(1, value - 1))
                  }
                  aria-label="Remove adult"
                  className="flex size-8 items-center justify-center rounded-full border border-[#dddddd] disabled:opacity-30"
                >
                  −
                </button>

                <span className="w-3 text-center text-xs">
                  {adults}
                </span>

                <button
                  type="button"
                  disabled={adults >= safeCapacity}
                  onClick={() =>
                    setAdults((value) =>
                      Math.min(safeCapacity, value + 1),
                    )
                  }
                  aria-label="Add adult"
                  className="flex size-8 items-center justify-center rounded-full border border-[#dddddd] disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>

            {/* Pets */}
            <div className="flex items-center justify-between py-3">
              <div>
                <h4 className="text-xs font-semibold">
                  Pets
                </h4>

                <p className="text-[11px] text-[#717171]">
                  Contact host about pets
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={pets <= 0}
                  onClick={() =>
                    setPets((value) => Math.max(0, value - 1))
                  }
                  aria-label="Remove pet"
                  className="flex size-8 items-center justify-center rounded-full border border-[#dddddd] disabled:opacity-30"
                >
                  −
                </button>

                <span className="w-3 text-center text-xs">
                  {pets}
                </span>

                <button
                  type="button"
                  onClick={() => setPets((value) => value + 1)}
                  aria-label="Add pet"
                  className="flex size-8 items-center justify-center rounded-full border border-[#dddddd]"
                >
                  +
                </button>
              </div>
            </div>

            <p className="text-[11px] leading-4 text-[#717171]">
              Maximum {safeCapacity} guests.
            </p>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setIsGuestsOpen(false)}
                className="text-xs font-semibold underline"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Availability */}
      <button
        type="button"
        disabled={!dates.checkIn || !dates.checkOut}
        className="mt-3 flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#e91e55] to-[#d50070] text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Check availability
      </button>
    </section>
  );
}