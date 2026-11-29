import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { jsonResponse, type PairStatus } from "../shared/pair";

const TABLE_NAME = process.env.TABLE_NAME;
const ADMINS_GROUP = process.env.ADMINS_GROUP_NAME ?? "Admins";

if (!TABLE_NAME) {
  throw new Error("TABLE_NAME environment variable is not set");
}

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

function callerGroups(event: APIGatewayProxyEvent): string[] {
  const claims = event.requestContext.authorizer?.claims as Record<string, unknown> | undefined;
  const raw = claims?.["cognito:groups"];
  if (typeof raw === "string") {
    return raw.split(",").map((g) => g.trim());
  }
  if (Array.isArray(raw)) {
    return raw.filter((g): g is string => typeof g === "string");
  }
  return [];
}

/**
 * POST /pairs/{id}/approve — approve or reject a pending Pair.
 *
 * Protected by the Cognito User Pool authorizer AND by group membership:
 * only callers whose Cognito groups claim contains "Admins" may call this.
 * Everyone else gets 403. Body: { "status": "approved" | "rejected" }.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  if (!callerGroups(event).includes(ADMINS_GROUP)) {
    return jsonResponse(403, {
      message: "Only members of the Admins group can approve or reject Pairs.",
    });
  }

  const id = event.pathParameters?.id;
  if (!id) {
    return jsonResponse(400, { message: "Pair id is required in the path" });
  }

  let body: unknown;
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    return jsonResponse(400, { message: "Request body must be valid JSON" });
  }

  const status = (body as Record<string, unknown>)?.status;
  if (status !== "approved" && status !== "rejected") {
    return jsonResponse(400, {
      message: 'status must be "approved" or "rejected"',
    });
  }

  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { id },
        UpdateExpression: "SET #status = :status",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: { ":status": status as PairStatus },
        ConditionExpression: "attribute_exists(id)",
        ReturnValues: "ALL_NEW",
      }),
    );
    return jsonResponse(200, result.Attributes ?? { id, status });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "ConditionalCheckFailedException") {
      return jsonResponse(404, { message: `No Pair found with id ${id}` });
    }
    console.error("Failed to update Pair status in DynamoDB", error);
    return jsonResponse(500, { message: "Could not update the Pair" });
  }
};
