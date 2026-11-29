import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  isValidSubmitPairInput,
  missingPhotoKeys,
  type Pair,
  type PairStatus,
} from "../shared/pair";

/**
 * AppSync Lambda resolver stub — one handler for every Pair operation.
 * AppSync routes by `event.info.fieldName`; this handler dispatches on it.
 * Kept deliberately small: list/get read DynamoDB, submitPair validates the
 * two-photo rule exactly like the REST handler and writes status "pending".
 *
 * Protected operations: the AppSync API uses Cognito User Pool auth, so every
 * field here requires a signed-in user; submitPair additionally requires a
 * caller identity (sub) from the request context.
 *
 * Visibility: Admins see every pair; other users see approved pairs plus
 * their own submissions. Photos live in a private S3 bucket, so every pair
 * returned carries short-lived presigned GET URLs (thenPhotoUrl/nowPhotoUrl).
 */

const TABLE_NAME = process.env.TABLE_NAME;
const BUCKET_NAME = process.env.BUCKET_NAME;
const ADMINS_GROUP = process.env.ADMINS_GROUP_NAME ?? "Admins";

if (!TABLE_NAME) {
  throw new Error("TABLE_NAME environment variable is not set");
}
if (!BUCKET_NAME) {
  throw new Error("BUCKET_NAME environment variable is not set");
}

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
// Keep presigned GET URLs free of checksum parameters (see rest-get-upload-url).
const s3 = new S3Client({
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

/** Presigned view URLs are valid for 1 hour. */
const VIEW_URL_EXPIRES_SECONDS = 3600;

interface AppSyncEvent {
  info: { fieldName: string };
  arguments: Record<string, unknown>;
  identity?: { sub?: string; username?: string; groups?: string[] | null } | null;
}

async function withPhotoUrls(pair: Pair): Promise<Pair> {
  const sign = (key: string) =>
    getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET_NAME, Key: key }), {
      expiresIn: VIEW_URL_EXPIRES_SECONDS,
    });
  const [thenPhotoUrl, nowPhotoUrl] = await Promise.all([
    sign(pair.thenPhotoKey),
    sign(pair.nowPhotoKey),
  ]);
  return { ...pair, thenPhotoUrl, nowPhotoUrl };
}

function canSee(pair: Pair, event: AppSyncEvent): boolean {
  if (pair.status === "approved") {
    return true;
  }
  const isAdmin = event.identity?.groups?.includes(ADMINS_GROUP) ?? false;
  return isAdmin || (!!event.identity?.sub && pair.submittedBy === event.identity.sub);
}

function decadeRange(decade: number): { from: number; to: number } {
  return { from: decade, to: decade + 9 };
}

export const handler = async (event: AppSyncEvent): Promise<unknown> => {
  const field = event.info.fieldName;
  const args = event.arguments ?? {};

  if (field === "getPair") {
    const id = args.id;
    if (typeof id !== "string") {
      throw new Error("getPair requires an id (ID!)");
    }
    const result = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id } }));
    const pair = result.Item as Pair | undefined;
    if (!pair || !canSee(pair, event)) {
      return null;
    }
    return withPhotoUrls(pair);
  }

  if (field === "listPairs") {
    const status = typeof args.status === "string" ? (args.status as PairStatus) : undefined;
    const place = typeof args.place === "string" ? args.place : undefined;
    const decade = typeof args.decade === "number" ? args.decade : undefined;

    const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
    let items = ((result.Items ?? []) as Pair[]).filter((p) => canSee(p, event));

    if (status) {
      items = items.filter((p) => p.status === status);
    }
    if (place) {
      items = items.filter((p) => p.place === place);
    }
    if (decade !== undefined) {
      const { from, to } = decadeRange(decade);
      items = items.filter((p) => p.oldYear >= from && p.oldYear <= to);
    }
    items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return Promise.all(items.map(withPhotoUrls));
  }

  if (field === "submitPair") {
    const input = args.input as Record<string, unknown> | undefined;
    if (!input) {
      throw new Error("submitPair requires an input (PairInput!)");
    }
    const missing = missingPhotoKeys(input);
    if (missing.length > 0) {
      throw new Error(
        "A Pair needs BOTH photos — an old photo and a new photo from the same spot. Single photos are not allowed.",
      );
    }
    if (!isValidSubmitPairInput(input)) {
      throw new Error(
        "title, place, oldYear, newYear, thenPhotoKey and nowPhotoKey are all required; oldYear and newYear must be integers.",
      );
    }
    const submittedBy = event.identity?.sub ?? event.identity?.username ?? "unknown";
    const pair: Pair = {
      id: randomUUID(),
      title: input.title.trim(),
      place: input.place.trim(),
      oldYear: input.oldYear,
      newYear: input.newYear,
      thenPhotoKey: input.thenPhotoKey.trim(),
      nowPhotoKey: input.nowPhotoKey.trim(),
      story: typeof input.story === "string" ? input.story : undefined,
      status: "pending",
      submittedBy,
      createdAt: new Date().toISOString(),
    };
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: pair }));
    return withPhotoUrls(pair);
  }

  throw new Error(`Unknown field: ${field}`);
};
