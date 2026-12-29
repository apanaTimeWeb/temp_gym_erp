// RESPONSIBILITY: Prevent duplicate offline mutations when a request with the same idempotency key is retried.
// DATA FLOW: MSW handler -> keyed response replay with payload fingerprint & X-Cache header -> original mutation once.
import { HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

interface CompletedReplayEntry {
  fingerprint: string;
  response: Response;
}

const completed = new Map<string, CompletedReplayEntry>();
const inFlight = new Map<string, { fingerprint: string; promise: Promise<Response> }>();
const MAX_ENTRIES = 100;

function buildMismatchResponse(): Response {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      message: 'Idempotency-Key was already used with a different request payload.',
      data: null,
      error: 'Conflict',
      errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
      statusCode: StatusCodes.CONFLICT,
    },
    { status: StatusCodes.CONFLICT },
  );
}

function cloneWithReplayHeader(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Cache', 'IDEMPOTENCY_HIT');
  return new Response(response.clone().body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function replayTrainerMockMutation(
  request: Request,
  execute: () => Promise<Response>,
): Promise<Response> {
  const key = request.headers.get('Idempotency-Key')?.trim();
  if (!key) return execute();
  const url = new URL(request.url);
  const fingerprint = await request.clone().text();
  const scopedKey = `${request.method}:${url.pathname}${url.search}:${key}`;

  const replay = completed.get(scopedKey);
  if (replay) {
    if (replay.fingerprint !== fingerprint) return buildMismatchResponse();
    return cloneWithReplayHeader(replay.response);
  }

  const pending = inFlight.get(scopedKey);
  if (pending) {
    if (pending.fingerprint !== fingerprint) return buildMismatchResponse();
    return cloneWithReplayHeader(await pending.promise);
  }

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
  inFlight.set(scopedKey, { fingerprint, promise: result });
  return (await result).clone();
}

/** Restores the mock replay registry for isolated tests. */
export function resetTrainerMockMutationReplays(): void {
  completed.clear();
  inFlight.clear();
}
