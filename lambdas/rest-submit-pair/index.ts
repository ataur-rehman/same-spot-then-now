import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { isValidSubmitPairInput, jsonResponse, missingPhotoKeys, type Pair } from "../shared/pair";

const TABLE_NAME = process.env.TABLE_NAME;

if (!TABLE_NAME) {
  throw new Error("TABLE_NAME environment variable is not set");
}

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

/**
 * POST /pairs — submit a new Pair for admin review.
 *
 * Protected by the Cognito User Pool authorizer (API Gateway). The caller is
 * identified from the authorizer claims; the Pair is created with status
 * "pending" and is only visible publicly once an Admin approves it.
 *
 * A Pair is ALWAYS two photos. A submission missing either the then-photo
 * key or the now-photo key is rejected with 400 — single photos are not
 * allowed in this app.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  let body: unknown;
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    return jsonResponse(400, { message: "Request body must be valid JSON" });
  }

  if (typeof body !== "object" || body === null) {
    return jsonResponse(400, { message: "Request body must be a JSON object" });
  }

  const missing = missingPhotoKeys(body as Record<string, unknown>);
  if (missing.length > 0) {
    return jsonResponse(400, {
      message:
        "A Pair needs BOTH photos — an old photo and a new photo from the same spot. Single photos are not allowed.",
      missing,
    });
  }

  if (!isValidSubmitPairInput(body)) {
    return jsonResponse(400, {
      message:
        "title, place, oldYear, newYear, thenPhotoKey and nowPhotoKey are all required; oldYear and newYear must be integers.",
    });
  }

  const claims = event.requestContext.authorizer?.claims as Record<string, string> | undefined;
  const submittedBy = claims?.sub ?? claims?.email ?? "unknown";

  const now = new Date().toISOString();
  const pair: Pair = {
    id: randomUUID(),
    title: body.title.trim(),
    place: body.place.trim(),
    oldYear: body.oldYear,
    newYear: body.newYear,
    thenPhotoKey: body.thenPhotoKey.trim(),
    nowPhotoKey: body.nowPhotoKey.trim(),
    story: typeof body.story === "string" ? body.story : undefined,
    status: "pending",
    submittedBy,
    createdAt: now,
  };

  try {
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: pair }));
  } catch (error) {
    console.error("Failed to save Pair to DynamoDB", error);
    return jsonResponse(500, { message: "Could not save the Pair" });
  }

  return jsonResponse(201, pair);
};
