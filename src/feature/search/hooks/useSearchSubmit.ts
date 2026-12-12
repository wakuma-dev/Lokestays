import { useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";

import { searchSchema } from "../schema/searchSchema";
import { canonicalizeDestination } from "../utils/destination.utils";
import type { SearchValues } from "../utils/search.utils";

export function useSearchSubmit() {
  const navigate = useNavigate();

  const handleSubmit = (values: SearchValues): string | null => {
    const checkIn = values.dates?.from
      ? format(values.dates.from, "yyyy-MM-dd")
      : undefined;
    const checkOut = values.dates?.to
      ? format(values.dates.to, "yyyy-MM-dd")
      : undefined;

    if (checkIn && checkOut && checkOut <= checkIn) {
      return "Check-out must be after check-in.";
    }

    const result = searchSchema.safeParse({
      destination: canonicalizeDestination(values.location),
      checkIn,
      checkOut,
      adults: values.guests.adults,
      children: values.guests.children,
      infants: values.guests.infants,
      pets: values.guests.pets,
    });

    if (!result.success) {
      return result.error.issues[0]?.message ?? "Please check your search details.";
    }

    void navigate({
      to: "/explore",
      search: result.data,
    });

    return null;
  };

  return { handleSubmit };
}