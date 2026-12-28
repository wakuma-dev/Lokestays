export function canonicalizeDestination(
  destination?: string,
): string | undefined {
  const normalized = destination?.trim().replace(/\s+/g, " ");
  if (!normalized) {
    return undefined;
  }
  return normalized;
}