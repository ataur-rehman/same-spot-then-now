import { config, isCognitoConfigured } from './config';

/**
 * Google sign-in through the Amazon Cognito Hosted UI.
 *
 * Flow: OAuth 2.0 authorization code grant with PKCE (no client secret in
 * the browser). The app sends the user to the Hosted UI with
 * identity_provider=Google; Cognito signs them in with Google, then
 * redirects back to this app with ?code=...; the app exchanges the code
 * at the Cognito /oauth2/token endpoint for an ID token, which is sent as
 * the Authorization header on every REST and GraphQL call.
 *
 * Tokens are kept in sessionStorage (cleared when the tab closes). The
 * redirect URI is the app's own origin + "/" and must be listed in the
 * Cognito app client's callback URLs (CDK: -c appUrl=...).
 */

const TOKEN_KEY = 'sstn.tokens';
const VERIFIER_KEY = 'sstn.pkce.verifier';
const STATE_KEY = 'sstn.pkce.state';

export interface SignedInUser {
  sub: string;
  email: string;
  name: string;
  groups: string[];
  idToken: string;
  expiresAt: number;
}

interface StoredTokens {
  idToken: string;
  expiresAt: number;
}

export function redirectUri(): string {
  return `${window.location.origin}/`;
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function randomString(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

async function sha256Challenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier),
  );
  return base64Url(new Uint8Array(digest));
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split('.')[1] ?? '';
  const padded = part.replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    atob(padded)
      .split('')
      .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join(''),
  );
  return JSON.parse(json) as Record<string, unknown>;
}

function readStored(): StoredTokens | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
}

/** The signed-in user, or null when signed out or the token expired. */
export function getCurrentUser(): SignedInUser | null {
  const stored = readStored();
  if (!stored || Date.now() >= stored.expiresAt) {
    return null;
  }
  const claims = decodeJwtPayload(stored.idToken);
  const groups = Array.isArray(claims['cognito:groups'])
    ? (claims['cognito:groups'] as unknown[]).filter(
        (g): g is string => typeof g === 'string',
      )
    : [];
  return {
    sub: String(claims.sub ?? ''),
    email: String(claims.email ?? ''),
    name: String(claims.name ?? claims.given_name ?? claims.email ?? ''),
    groups,
    idToken: stored.idToken,
    expiresAt: stored.expiresAt,
  };
}

/** ID token for the Authorization header, or null when signed out. */
export function getIdToken(): string | null {
  return getCurrentUser()?.idToken ?? null;
}

export function isAdmin(user: SignedInUser | null): boolean {
  return user?.groups.includes('Admins') ?? false;
}

export function isSignInEnabled(): boolean {
  return isCognitoConfigured;
}

/** Redirects to the Cognito Hosted UI, straight to Google. */
export async function signIn(): Promise<void> {
  if (!isCognitoConfigured || !config.cognitoClientId) {
    return;
  }
  const verifier = randomString();
  const state = randomString();
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: config.cognitoClientId,
    response_type: 'code',
    scope: 'openid email profile',
    redirect_uri: redirectUri(),
    identity_provider: 'Google',
    state,
    code_challenge: await sha256Challenge(verifier),
    code_challenge_method: 'S256',
  });
  window.location.assign(
    `https://${config.cognitoDomain}/oauth2/authorize?${params.toString()}`,
  );
}

/** Clears the local session and signs out of the Hosted UI. */
export function signOut(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  if (!isCognitoConfigured || !config.cognitoClientId) {
    window.location.assign(redirectUri());
    return;
  }
  const params = new URLSearchParams({
    client_id: config.cognitoClientId,
    logout_uri: redirectUri(),
  });
  window.location.assign(
    `https://${config.cognitoDomain}/logout?${params.toString()}`,
  );
}

/**
 * If the URL carries ?code=... from the Hosted UI, exchanges it for tokens
 * and cleans the URL. Returns the signed-in user (or null).
 */
export async function completeSignIn(): Promise<SignedInUser | null> {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error_description');
  if (!code && !error) {
    return getCurrentUser();
  }
  window.history.replaceState({}, document.title, url.pathname);
  if (error) {
    throw new Error(`Sign-in failed: ${error}`);
  }

  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  const expectedState = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  if (!verifier || !config.cognitoClientId) {
    throw new Error('Sign-in failed: missing PKCE verifier. Try again.');
  }
  if (url.searchParams.get('state') !== expectedState) {
    throw new Error('Sign-in failed: state mismatch. Try again.');
  }

  const res = await fetch(`https://${config.cognitoDomain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.cognitoClientId,
      code: code ?? '',
      redirect_uri: redirectUri(),
      code_verifier: verifier,
    }).toString(),
  });
  if (!res.ok) {
    throw new Error(`Sign-in failed: token exchange returned ${res.status}`);
  }
  const body = (await res.json()) as { id_token: string; expires_in: number };
  const tokens: StoredTokens = {
    idToken: body.id_token,
    // Renew a minute early so a request never goes out with a dead token.
    expiresAt: Date.now() + (body.expires_in - 60) * 1000,
  };
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  return getCurrentUser();
}
