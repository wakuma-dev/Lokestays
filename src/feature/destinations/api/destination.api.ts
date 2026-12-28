import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import { resolveCityIdentity } from "@/feature/property/api/location.client";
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
  const cityIdentity = await resolveCityIdentity(normalizedCity);
  const propertiesQuery = query(
    collection(db, "propertyDrafts"),
    where("status", "==", "approved"),
    where("location.cityId", "==", cityIdentity.cityId),
  );
  const snapshot = await getDocs(propertiesQuery);
  return snapshot.docs.map((document) => {
    const rawProperty: unknown = {
      ...document.data(),
      id: document.id,
    };
    return propertiesSchema.parse(rawProperty);
  });
}