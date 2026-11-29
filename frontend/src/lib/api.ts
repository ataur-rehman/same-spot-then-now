import { getIdToken } from '../auth';
import { config, isApiConfigured } from '../config';
import { seedPairs } from '../data/seedPairs';
import type { NewPairInput, Pair, PairStatus } from '../types';

/**
 * API layer.
 *
 * Live mode (VITE_API_URL and VITE_GRAPHQL_URL set):
 *   - GraphQL (AppSync, Cognito-protected): listPairs, getPair.
 *   - REST (API Gateway, Cognito-protected): GET /upload-url,
 *     POST /pairs, POST /pairs/{id}/approve.
 *   Every call sends the Cognito ID token as the Authorization header.
 *   Photos go straight from the browser to S3 with a presigned PUT URL.
 *
 * Demo mode (nothing configured): everything runs in memory against the
 * seed data, so the UI can be explored without AWS.
 */

// In-memory local store, seeded from the demo data.
let localPairs: Pair[] = [...seedPairs];

// In live mode only the approved seed pairs are shown (as static gallery
// content); pending/rejected seeds exist only to demo the queue locally.
const liveSeedPairs: Pair[] = seedPairs.filter(
  (pair) => pair.status === 'approved',
);

export function resetLocalPairs(): void {
  localPairs = [...seedPairs];
}

const PAIR_FIELDS =
  'id title place oldYear newYear thenPhotoKey nowPhotoKey thenPhotoUrl nowPhotoUrl story status submittedBy createdAt';

function authHeader(): Record<string, string> {
  const token = getIdToken();
  if (!token) {
    throw new Error('Please sign in with Google first.');
  }
  return { Authorization: token };
}

async function errorMessage(res: Response, action: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string };
    if (body.message) {
      return `${action} failed (${res.status}): ${body.message}`;
    }
  } catch {
    // Non-JSON error body; fall through to the status code.
  }
  return `${action} failed (${res.status})`;
}

async function graphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch(config.graphqlUrl as string, {
    body: JSON.stringify({ query, variables }),
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error(`GraphQL request failed: ${res.status}`);
  }
  const body = (await res.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (body.errors?.length) {
    throw new Error(body.errors[0].message);
  }
  return body.data as T;
}

/**
 * List pairs. Seed pairs (static photos shipped with the app) are always
 * shown; when signed in, pairs from the live backend are added. Signed
 * out, the live API is not called (it requires Cognito auth).
 */
export async function listPairs(): Promise<Pair[]> {
  if (!isApiConfigured) {
    return [...localPairs];
  }
  if (!getIdToken()) {
    return [...liveSeedPairs];
  }
  const data = await graphql<{ listPairs: Pair[] | null }>(
    `query ListPairs { listPairs { ${PAIR_FIELDS} } }`,
  );
  return [...(data.listPairs ?? []), ...liveSeedPairs];
}

/** Pairs to show when the live API cannot be reached (static seeds). */
export function fallbackPairs(): Pair[] {
  return isApiConfigured ? [...liveSeedPairs] : [...localPairs];
}

/** GraphQL: fetch one pair by id. */
export async function getPair(id: string): Promise<Pair | undefined> {
  if (!isApiConfigured) {
    return localPairs.find((pair) => pair.id === id);
  }
  const seed = liveSeedPairs.find((pair) => pair.id === id);
  if (seed) {
    return seed;
  }
  const data = await graphql<{ getPair: Pair | null }>(
    `query GetPair($id: ID!) { getPair(id: $id) { ${PAIR_FIELDS} } }`,
    { id },
  );
  return data.getPair ?? undefined;
}

/**
 * Upload one photo of a pair. Live: asks the REST API for a presigned S3
 * PUT URL, then uploads the file straight to S3. Returns the S3 key.
 * Demo: no upload, returns a placeholder key.
 */
export async function uploadPhoto(
  file: File,
  kind: 'then' | 'now',
): Promise<string> {
  if (!isApiConfigured) {
    return `local/${kind}/${Date.now()}-${file.name}`;
  }
  const params = new URLSearchParams({
    kind,
    filename: file.name,
    contentType: file.type || 'image/jpeg',
  });
  const res = await fetch(`${config.apiUrl}/upload-url?${params.toString()}`, {
    headers: authHeader(),
  });
  if (!res.ok) {
    throw new Error(await errorMessage(res, 'Getting an upload URL'));
  }
  const { uploadUrl, key } = (await res.json()) as {
    uploadUrl: string;
    key: string;
  };
  const put = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'image/jpeg' },
    body: file,
  });
  if (!put.ok) {
    throw new Error(`Uploading the ${kind} photo to S3 failed (${put.status})`);
  }
  return key;
}

/** REST POST /pairs: submit a new pair (stored as pending). */
export async function submitPair(input: NewPairInput): Promise<Pair> {
  if (!isApiConfigured) {
    const created: Pair = {
      ...input,
      id: `local-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    localPairs = [created, ...localPairs];
    return created;
  }
  // The server sets id, status, submittedBy and createdAt; local preview
  // URLs are never sent.
  const body = {
    title: input.title,
    place: input.place,
    oldYear: input.oldYear,
    newYear: input.newYear,
    thenPhotoKey: input.thenPhotoKey,
    nowPhotoKey: input.nowPhotoKey,
    story: input.story,
  };
  const res = await fetch(`${config.apiUrl}/pairs`, {
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error(await errorMessage(res, 'Submitting the pair'));
  }
  return (await res.json()) as Pair;
}

/** REST POST /pairs/{id}/approve with { status } — Admins only. */
async function decidePair(
  id: string,
  status: Exclude<PairStatus, 'pending'>,
): Promise<Pair> {
  if (!isApiConfigured) {
    const pair = localPairs.find((item) => item.id === id);
    if (!pair) {
      throw new Error(`Pair not found: ${id}`);
    }
    const updated: Pair = { ...pair, status };
    localPairs = localPairs.map((item) => (item.id === id ? updated : item));
    return updated;
  }
  const res = await fetch(
    `${config.apiUrl}/pairs/${encodeURIComponent(id)}/approve`,
    {
      body: JSON.stringify({ status }),
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      method: 'POST',
    },
  );
  if (!res.ok) {
    throw new Error(await errorMessage(res, `Marking the pair ${status}`));
  }
  return (await res.json()) as Pair;
}

export function approvePair(id: string): Promise<Pair> {
  return decidePair(id, 'approved');
}

export function rejectPair(id: string): Promise<Pair> {
  return decidePair(id, 'rejected');
}
