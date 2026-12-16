import { z } from "zod";
import type { DateRange } from "react-day-picker";
import { searchSchema } from "../schema/searchSchema";
export type SearchParams = z.infer<typeof searchSchema>;
export type SearchValues = {
  location: string;
  dates?: DateRange;
  guests: {
    adults: number;
    children: number;
    infants: number;
    pets: number;
  };
};