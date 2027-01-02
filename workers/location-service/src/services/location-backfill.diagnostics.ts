export interface LocationBackfillIssue {
  path: string;
  code: string;
}

export interface LocationBackfillDiagnosticDetails {
  route?: "scan" | "property";
  propertyId?: string;
  dryRun?: boolean;
  scannedDocuments?: number;
  approvedProperties?: number;
  candidateCount?: number;
  alreadyNormalizedCount?: number;
  skippedCount?: number;
  boundaryCount?: number;
  cityAreaId?: number;
  reason?: string;
  errorCode?: string;
  httpStatus?: number;
  validationIssues?: LocationBackfillIssue[];
}

export function logLocationBackfillDiagnostic(
  stage: string,
  details: LocationBackfillDiagnosticDetails = {},
): void {
  console.info(
    JSON.stringify({
      event: "location_backfill",
      stage,
      ...details,
    }),
  );
}
