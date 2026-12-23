// RESPONSIBILITY: Pure domain helpers for outbox-to-job status mapping, queue extraction, and secret redaction (Rules 52, 75, 89).
// FLOW: Mappers, services, and repositories -> superadmin-jobs.domain.ts (zero Nest/DB imports).

import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { JOBS_CANCELLED_SENTINEL } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { BackgroundJobStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';

const SENSITIVE_KEY_RE =
  /(secret|password|token|hash|aadhaar|apikey|api_key|private|authorization|cookie|email|phone|credential)/i;

/** Extracts normalized lowercase queue prefix from a 3-part DOMAIN.ENTITY.ACTION event name. */
export function extractQueueName(eventName: string): string {
  const part = eventName.split('.')[0]?.trim().toLowerCase();
  return part || 'default';
}

/** Maps persistent events_outbox status (+ cancel sentinel) onto frozen FE BackgroundJobStatus. */
export function mapOutboxStatusToJobStatus(
  status: OutboxEventStatus,
  lastError: string | null,
): BackgroundJobStatus {
  if (status === OutboxEventStatus.PUBLISHED) return BackgroundJobStatus.COMPLETED;
  if (status === OutboxEventStatus.FAILED) {
    return lastError === JOBS_CANCELLED_SENTINEL
      ? BackgroundJobStatus.CANCELLED
      : BackgroundJobStatus.FAILED;
  }
  return BackgroundJobStatus.DELAYED;
}

/** Recursively redacts sensitive keys from event payloads before exposing on wire (Rule 52). */
export function sanitizeJobPayload(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeJobPayload(item, depth + 1));
  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    output[key] = SENSITIVE_KEY_RE.test(key) ? '[REDACTED]' : sanitizeJobPayload(entry, depth + 1);
  }
  return output;
}

/** Normalizes bulk ID arrays for stable idempotency fingerprinting. */
export function normalizeJobIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()))].sort();
}

/** Sanitizes failure text to avoid leaking raw stack traces or credentials. */
export function sanitizeFailureReason(raw: string | null): string {
  if (!raw) return 'Job execution failed.';
  if (raw === JOBS_CANCELLED_SENTINEL) return 'Cancelled by Superadmin.';
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? '';
  return firstLine.slice(0, 200) || 'Job execution failed.';
}
