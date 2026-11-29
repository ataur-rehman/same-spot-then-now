import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { jsonResponse } from "../shared/pair";

const BUCKET_NAME = process.env.BUCKET_NAME;

if (!BUCKET_NAME) {
  throw new Error("BUCKET_NAME environment variable is not set");
}

// SDK v3 (>= 3.729) adds a default CRC32 checksum to presigned PUT URLs,
// computed for an empty body, so S3 rejects the browser's real upload.
// WHEN_REQUIRED keeps the presigned URL free of checksum parameters.
const s3 = new S3Client({
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

/** Presigned PUT URLs are valid for 15 minutes. */
const URL_EXPIRES_SECONDS = 900;

const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];

function sanitizeFilename(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 100) || "photo";
}

/**
 * GET /upload-url?kind=then|now&filename=...&contentType=image/jpeg
 *
 * Protected by the Cognito User Pool authorizer (API Gateway). Returns a
 * presigned S3 PUT URL the frontend uploads one photo to, plus the object
 * key to send later in POST /pairs as thenPhotoKey / nowPhotoKey.
 * `kind` must be "then" or "now" — one URL per photo of the Pair.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const kind = event.queryStringParameters?.kind;
  if (kind !== "then" && kind !== "now") {
    return jsonResponse(400, { message: 'Query parameter kind must be "then" or "now"' });
  }

  const filename = event.queryStringParameters?.filename;
  if (!filename) {
    return jsonResponse(400, { message: "Query parameter filename is required" });
  }

  const contentType = event.queryStringParameters?.contentType ?? "image/jpeg";
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    return jsonResponse(400, {
      message: `contentType must be one of ${ALLOWED_CONTENT_TYPES.join(", ")}`,
    });
  }

  const claims = event.requestContext.authorizer?.claims as Record<string, string> | undefined;
  const userId = claims?.sub ?? "anonymous";

  const key = `uploads/${userId}/${kind}/${randomUUID()}-${sanitizeFilename(filename)}`;

  try {
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: URL_EXPIRES_SECONDS },
    );
    return jsonResponse(200, { uploadUrl, key, expiresIn: URL_EXPIRES_SECONDS });
  } catch (error) {
    console.error("Failed to create presigned upload URL", error);
    return jsonResponse(500, { message: "Could not create an upload URL" });
  }
};
