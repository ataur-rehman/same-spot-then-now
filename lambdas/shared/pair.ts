/**
 * Shared Pair model for the Same Spot, Then & Now Lambdas.
 *
 * A Pair is ALWAYS two photos — an old photo and a new photo taken from the
 * exact same spot in Lahore — plus the story that connects them. Single
 * photos are never a valid Pair and are rejected by submitPair.
 */

export type PairStatus = "pending" | "approved" | "rejected";

export interface Pair {
  id: string;
  title: string;
  /** e.g. "Badshahi Mosque", "Mall Road / GPO", "Anarkali Bazaar", "Lahore Fort Alamgiri Gate", "FAST-NUCES Lahore" */
  place: string;
  oldYear: number;
  newYear: number;
  thenPhotoKey: string;
  nowPhotoKey: string;
  thenPhotoUrl?: string;
  nowPhotoUrl?: string;
  story?: string;
  status: PairStatus;
  submittedBy: string;
  createdAt: string;
}

export interface SubmitPairInput {
  title: string;
  place: string;
  oldYear: number;
  newYear: number;
  thenPhotoKey: string;
  nowPhotoKey: string;
  story?: string;
}

/** Fields a client must supply to create a Pair. Both photo keys are required. */
export function isValidSubmitPairInput(body: unknown): body is SubmitPairInput {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const b = body as Record<string, unknown>;
  return (
    typeof b.title === "string" &&
    b.title.trim().length > 0 &&
    typeof b.place === "string" &&
    b.place.trim().length > 0 &&
    typeof b.oldYear === "number" &&
    Number.isInteger(b.oldYear) &&
    typeof b.newYear === "number" &&
    Number.isInteger(b.newYear) &&
    typeof b.thenPhotoKey === "string" &&
    b.thenPhotoKey.trim().length > 0 &&
    typeof b.nowPhotoKey === "string" &&
    b.nowPhotoKey.trim().length > 0
  );
}

/** The one rule that defines the product: a Pair needs BOTH photos. */
export function missingPhotoKeys(body: Record<string, unknown>): string[] {
  const missing: string[] = [];
  if (typeof body.thenPhotoKey !== "string" || body.thenPhotoKey.trim() === "") {
    missing.push("thenPhotoKey");
  }
  if (typeof body.nowPhotoKey !== "string" || body.nowPhotoKey.trim() === "") {
    missing.push("nowPhotoKey");
  }
  return missing;
}

export function jsonResponse(
  statusCode: number,
  body: unknown,
): {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
} {
  return {
    statusCode,
    // CORS: the browser calls this API from the Amplify app. Auth uses the
    // Authorization header (no cookies), so a wildcard origin is safe here;
    // API Gateway still answers preflight only for the configured origins.
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
    },
    body: JSON.stringify(body),
  };
}
