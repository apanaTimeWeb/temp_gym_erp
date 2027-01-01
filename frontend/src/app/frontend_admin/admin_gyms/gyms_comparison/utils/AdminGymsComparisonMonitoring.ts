// RESPONSIBILITY: Provides a sanitized observability helper boundary for gyms_comparison error boundaries.
// DATA FLOW: error.tsx -> logger transport without PII or raw stack leakage.

import { logger } from '@/lib/logger';

export function logAdminGymsComparisonError(error: Error & { digest?: string }, moduleContext: string): void {
  logger.error('Admin gyms comparison boundary captured an error', {
    errorName: error.name || 'Error',
    ...(error.digest ? { digest: error.digest } : {}),
    module: moduleContext,
  });
}
