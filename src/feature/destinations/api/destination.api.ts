import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase/firestore";
import {
  propertiesSchema,
  type Properties,
} from "@/feature/properties/schema/propertiesSchema";

export async function getDestinationProperties(
  city: string,
): Promise<Properties[]> {
  const normalizedCity = city.trim();

  if (normalizedCity.length < 2) {
    throw new Error("A valid destination city is required.");
  }

  const propertiesQuery = query(
    collection(db, "propertyDrafts"),
    where("status", "==", "approved"),
    where("location.city", "==", normalizedCity),
  );

  const snapshot = await getDocs(propertiesQuery);

  return snapshot.docs.map((document) => {
    const rawProperty: unknown = {
      ...document.data(),
      id: document.id,
    };

    // Validate every Firestore document at the application boundary.
    return propertiesSchema.parse(rawProperty);
  });
}