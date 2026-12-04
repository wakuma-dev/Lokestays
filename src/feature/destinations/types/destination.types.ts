import { z } from "zod";
import { destinationSchema,
         destinationSlugSchema,
         destinationsSchema
} from "@/feature/destinations";

export type Destination = z.infer<typeof destinationSchema>;
export type Destinations = z.infer<typeof destinationsSchema>;
export type DestinationSlug = z.infer<typeof destinationSlugSchema>;