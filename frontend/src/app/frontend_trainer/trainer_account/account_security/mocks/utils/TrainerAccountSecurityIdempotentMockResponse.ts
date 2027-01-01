// RESPONSIBILITY: Prevent duplicate offline mutations when a request with the same idempotency key is retried.
// DATA FLOW: MSW handler -> keyed response replay with X-Cache: IDEMPOTENCY_HIT or 409 mismatch -> original mutation exactly once.
import { StatusCodes } from 'http-status-codes';
import { HttpResponse } from 'msw';

interface StoredReplayEntry {
  readonly payloadFingerprint: string;
  readonly response: Response;
}

const completed = new Map<string, StoredReplayEntry>();
const inFlight = new Map<string, { payloadFingerprint: string; promise: Promise<Response> }>();
const MAX_ENTRIES = 100;

function cloneWithReplayHeader(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Cache', 'IDEMPOTENCY_HIT');
  return new Response(response.clone().body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function buildMismatchResponse(): Response {
  return HttpResponse.json(
    {
      success: false,
      message: 'Idempotency key was already used with a different request payload.',
      data: null,
      error: 'Conflict',
      errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
      statusCode: StatusCodes.CONFLICT,
      requestId: crypto.randomUUID(),
    },
    { status: StatusCodes.CONFLICT },
  );
}

export async function replayTrainerMockMutation(
  request: Request, execute: () => Promise<Response>,
): Promise<Response> {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return execute();
  const url = new URL(request.url);
  const scopedKey = `${request.method}:${url.pathname}${url.search}:${key}`;
  const payloadFingerprint = await request.clone().text();
  const replay = completed.get(scopedKey);
  if (replay) {
    if (replay.payloadFingerprint !== payloadFingerprint) return buildMismatchResponse();
    return cloneWithReplayHeader(replay.response);
  }
  const pending = inFlight.get(scopedKey);
  if (pending) {
    if (pending.payloadFingerprint !== payloadFingerprint) return buildMismatchResponse();
    return cloneWithReplayHeader(await pending.promise);
  }

  const promise = execute().then(response => {
    if (response.ok) {
      if (completed.size >= MAX_ENTRIES) {
        const oldest = completed.keys().next().value;
        if (oldest !== undefined) completed.delete(oldest);
      }
      completed.set(scopedKey, { payloadFingerprint, response: response.clone() });
    }
    return response;
  }).finally(() => inFlight.delete(scopedKey));
  inFlight.set(scopedKey, { payloadFingerprint, promise });
  return (await promise).clone();
}

/** Restores the mock replay registry for isolated tests. */
export function resetTrainerMockMutationReplays(): void {
  completed.clear();
  inFlight.clear();
}
