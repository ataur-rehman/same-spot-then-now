/**
 * Runtime configuration, read from Vite environment variables.
 * Every value is optional: with nothing configured the app runs in
 * local demo mode against the seed data (see src/lib/api.ts).
 *
 * Copy .env.example to .env.local to configure a real backend.
 * Never put secrets in these values — they are shipped to the browser.
 *
 * Locked project defaults (FAST-NUCES final project, roll 22L-7841):
 * AWS region ap-south-1 and Cognito domain prefix
 * "same-spot-then-now", i.e. the Hosted UI domain
 * same-spot-then-now.auth.ap-south-1.amazoncognito.com.
 * Google OAuth client (Web application, in Ata's Google Cloud
 * project, client name "Same Spot, Then & Now"):
 * client ID 468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com
 * — a public identifier, safe as a default. Its client SECRET is
 * never stored here: Ata sets the real secret in his local
 * deploy-time config himself. Only the placeholder
 * GOOGLE_CLIENT_SECRET appears anywhere in this repo.
 * The Cognito app client ID and user pool ID have no default — they
 * are set when the Cognito user pool is created (deploy step, run
 * by Ata).
 */
export interface AppConfig {
  apiUrl: string | undefined;
  graphqlUrl: string | undefined;
  cognitoDomain: string;
  cognitoClientId: string | undefined;
  userPoolId: string | undefined;
  cognitoRegion: string;
  /** Google OAuth client ID (public identifier) for the Google IdP. */
  googleClientId: string;
}

export const COGNITO_DOMAIN =
  'same-spot-then-now.auth.ap-south-1.amazoncognito.com';
export const COGNITO_REGION = 'ap-south-1';
export const GOOGLE_CLIENT_ID =
  '468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com';

const env = import.meta.env;

/** Trailing slashes removed: the CDK ApiUrl output ends with "/prod/". */
function trimUrl(value: string | undefined): string | undefined {
  return value ? value.replace(/\/+$/, '') : undefined;
}

/**
 * Variable names follow README step 4 (VITE_COGNITO_USER_POOL_ID,
 * VITE_COGNITO_USER_POOL_CLIENT_ID, VITE_AWS_REGION). The older short
 * names are still accepted as fallbacks.
 */
export const config: AppConfig = {
  apiUrl: trimUrl(env.VITE_API_URL),
  graphqlUrl: trimUrl(env.VITE_GRAPHQL_URL),
  cognitoDomain: (env.VITE_COGNITO_DOMAIN || COGNITO_DOMAIN).replace(
    /^https?:\/\//,
    '',
  ),
  cognitoClientId:
    env.VITE_COGNITO_USER_POOL_CLIENT_ID ||
    env.VITE_COGNITO_CLIENT_ID ||
    undefined,
  userPoolId:
    env.VITE_COGNITO_USER_POOL_ID || env.VITE_USER_POOL_ID || undefined,
  cognitoRegion:
    env.VITE_AWS_REGION || env.VITE_COGNITO_REGION || COGNITO_REGION,
  googleClientId: env.VITE_GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID,
};

/** True only when the values needed for Cognito Hosted UI are present. */
export const isCognitoConfigured = Boolean(
  config.cognitoDomain && config.cognitoClientId && config.userPoolId,
);

/** True when the live REST and GraphQL backends are both configured. */
export const isApiConfigured = Boolean(config.apiUrl && config.graphqlUrl);
