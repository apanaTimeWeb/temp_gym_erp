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
