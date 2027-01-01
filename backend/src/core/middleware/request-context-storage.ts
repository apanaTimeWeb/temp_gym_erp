// RESPONSIBILITY: Provides the shared AsyncLocalStorage instance for request-scoped context propagation (Rule 57).
// FLOW: RequestContextMiddleware enters store -> Guards enrich actor/tenantScope -> Services/Repos/Logs read safely.

import { AsyncLocalStorage } from 'node:async_hooks';

import type { RequestExecutionContext } from '@/core/types/tenant-context.types';

/**
 * Single process-wide AsyncLocalStorage carrying trusted per-request context.
 * Lives in src/core/ so both core middleware/guards/filters and infrastructure services share it
 * without introducing any core -> infrastructure circular dependency.
 */
export const requestContextStorage = new AsyncLocalStorage<RequestExecutionContext>();

/**
 * Reads the active request context if executing inside an HTTP/job AsyncLocalStorage scope.
 */
export function getCurrentRequestContext(): RequestExecutionContext | undefined {
  return requestContextStorage.getStore();
}

/** Completion telemetry emitted once per HTTP response after final statusCode is flushed (Rule 32). */
export interface HttpCompletionEvent {
  readonly method: string;
  readonly route: string;
  readonly statusCode: number;
  readonly durationMs: number;
}

type HttpCompletionListener = (event: HttpCompletionEvent) => void;
let completionListener: HttpCompletionListener | null = null;

/**
 * Registers an infrastructure metrics observer without introducing a core -> infrastructure dependency.
 */
export function registerHttpCompletionListener(listener: HttpCompletionListener): void {
  completionListener = listener;
}

/**
 * Emits a completed HTTP response sample to the registered observer, if any.
 */
export function emitHttpCompletion(event: HttpCompletionEvent): void {
  completionListener?.(event);
}
