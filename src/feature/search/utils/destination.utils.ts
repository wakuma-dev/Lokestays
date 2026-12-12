import { destinations } from "@/feature/destinations/data/destinations";

const destinationAliases: Record<string, string> = {
  hawasa: "Hawassa",
  "hawasa town": "Hawassa",
  "addis ketama": "Addis Ketema",
};

const destinationCityNames: Record<string, string[]> = {
  Hawassa: ["Hawassa", "Hawasa", "Hawasa Town"],
};

const searchableCityNames = [
  ...destinations.map(({ name }) => name),
  "Sebeta",
  "Addis Ketema",
];

export function canonicalizeDestination(
  destination?: string,
): string | undefined {
  const normalizedDestination = destination?.trim().replace(/\s+/g, " ");

  if (!normalizedDestination) {
    return undefined;
  }

  const alias = destinationAliases[normalizedDestination.toLowerCase()];

  return (
    alias ??
    searchableCityNames.find(
      (name) => name.toLowerCase() === normalizedDestination.toLowerCase(),
    ) ??
    normalizedDestination
  );
}

export function getDestinationCityNames(
  destination?: string,
): string[] {
  const canonicalDestination = canonicalizeDestination(destination);

  if (!canonicalDestination) {
    return [];
  }

  return destinationCityNames[canonicalDestination] ?? [
    canonicalDestination,
  ];
}
