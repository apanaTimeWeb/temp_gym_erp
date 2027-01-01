// RESPONSIBILITY: Prevent duplicate offline mutations and detect payload mismatches per Rule 103.
// DATA FLOW: MSW handler -> keyed fingerprint replay (X-Cache: IDEMPOTENCY_HIT) or 409 CONFLICT -> original mutation exactly once.
import { StatusCodes } from 'http-status-codes';
import { HttpResponse } from 'msw';

interface CompletedEntry {
  fingerprint: string;
  response: Response;
}

const completed = new Map<string, CompletedEntry>();
const inFlight = new Map<string, Promise<Response>>();
const MAX_ENTRIES = 100;

async function readRequestFingerprint(request: Request): Promise<string> {
  if (request.method === 'GET' || request.method === 'HEAD') return '';
  try {
    return await request.clone().text();
  } catch {
    return '';
  }
}

export async function replayTrainerMockMutation(
  request: Request,
  execute: () => Promise<Response>,
): Promise<Response> {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return execute();
  const url = new URL(request.url);
  const scopedKey = `${request.method}:${url.pathname}${url.search}:${key}`;
  const fingerprint = await readRequestFingerprint(request);

  const entry = completed.get(scopedKey);
  if (entry) {
    if (entry.fingerprint !== fingerprint) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          message: 'Idempotency key already used with a different request payload.',
          data: null,
          error: 'CONFLICT',
          errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
          statusCode: StatusCodes.CONFLICT,
        },
        { status: StatusCodes.CONFLICT },
      );
    }
    const cloned = entry.response.clone();
    const headers = new Headers(cloned.headers);
    headers.set('X-Cache', 'IDEMPOTENCY_HIT');
    return new Response(cloned.body, { status: cloned.status, statusText: cloned.statusText, headers });
  }

  const pending = inFlight.get(scopedKey);
  if (pending) return (await pending).clone();

  const result = execute()
    .then((response) => {
      if (response.ok) {
        if (completed.size >= MAX_ENTRIES) {
          const oldest = completed.keys().next().value;
          if (oldest !== undefined) completed.delete(oldest);
        }
        completed.set(scopedKey, { fingerprint, response: response.clone() });
      }
      return response;
    })
    .finally(() => inFlight.delete(scopedKey));
  inFlight.set(scopedKey, result);
  return (await result).clone();
}

/** Restores the mock replay registry for isolated tests. */
export function resetTrainerMockMutationReplays(): void {
  completed.clear();
  inFlight.clear();
}
