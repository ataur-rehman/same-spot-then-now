import type { CognitoUserPoolTriggerEvent } from "aws-lambda";
import {
  AdminAddUserToGroupCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";

/**
 * Post Confirmation trigger: adds every newly confirmed user to the
 * "Users" group so the REST / GraphQL APIs can authorise them.
 *
 * - Group membership is idempotent in practice; if Cognito reports the user
 *   is already in the group, that is logged and treated as success.
 * - This handler must never block sign-up: any failure is logged and the
 *   event is returned unchanged, so confirmation still completes.
 * - Only non-sensitive identifiers are logged (username / userPoolId);
 *   never log tokens, passwords, or attribute values.
 */
const client = new CognitoIdentityProviderClient({});

const USERS_GROUP = process.env.USERS_GROUP_NAME ?? "Users";

export const handler = async (
  event: CognitoUserPoolTriggerEvent,
): Promise<CognitoUserPoolTriggerEvent> => {
  const userPoolId = event.userPoolId;
  const username = event.userName;

  try {
    await client.send(
      new AdminAddUserToGroupCommand({
        UserPoolId: userPoolId,
        Username: username,
        GroupName: USERS_GROUP,
      }),
    );
    console.log(`Added user ${username} to group ${USERS_GROUP} in pool ${userPoolId}`);
  } catch (error) {
    // Already-in-group (and any other) failures must not block confirmation.
    const message = error instanceof Error ? error.message : String(error);
    const name = error instanceof Error ? error.name : "UnknownError";
    console.warn(
      `Could not add user ${username} to group ${USERS_GROUP} (${name}): ${message}. Continuing sign-up.`,
    );
  }

  return event;
};
