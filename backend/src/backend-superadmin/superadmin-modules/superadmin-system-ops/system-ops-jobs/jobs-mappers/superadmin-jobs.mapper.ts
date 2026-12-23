// RESPONSIBILITY: JSON wire mappers translating events_outbox rows into frozen FE job contracts (Rules 52, 75, 89).
// FLOW: QueryService/Orchestrator -> SuperadminJobsMapper -> ApiSuccess payloads.

import {
  extractQueueName,
  mapOutboxStatusToJobStatus,
  sanitizeFailureReason,
  sanitizeJobPayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-domain/superadmin-jobs.domain';

import type {
  BackgroundJobWire,
  QueueHealthWire,
  RawOutboxJobRow,
  RawQueueHealthRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

function toIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Maps raw events_outbox rows onto frozen FE BackgroundJobSchema and QueueHealth payloads. */
export const SuperadminJobsMapper = {
  /** Maps one events_outbox row into a redacted BackgroundJobWire item. */
  toJobWire(row: RawOutboxJobRow): BackgroundJobWire {
    const occurred = new Date(row.occurred_at);
    const finished = row.published_at ? new Date(row.published_at) : null;
    const durationMs =
      finished && !Number.isNaN(finished.getTime()) && !Number.isNaN(occurred.getTime())
        ? Math.max(0, finished.getTime() - occurred.getTime())
        : undefined;

    return {
      id: row.id,
      queueName: extractQueueName(row.event_name),
      jobName: row.event_name,
      status: mapOutboxStatusToJobStatus(row.status, row.last_error),
      attempts: Number(row.attempts),
      ...(row.last_error ? { error: sanitizeFailureReason(row.last_error) } : {}),
      createdAt: toIso(row.created_at),
      ...(finished ? { finishedAt: finished.toISOString() } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
      ...(row.payload ? { payload: sanitizeJobPayload(row.payload) } : {}),
    };
  },

  /** Maps per-prefix SQL aggregates and recent failure rows into QueueHealthWire. */
  toQueueHealthWire(
    queues: readonly RawQueueHealthRow[],
    recentFailures: readonly RawOutboxJobRow[],
  ): QueueHealthWire {
    let waiting = 0;
    let failed24h = 0;
    let deadLetter = 0;
    let oldestWaitingMinutes = 0;

    const mappedQueues = queues.map((q) => {
      const w = Number(q.waiting);
      const f = Number(q.failed_24h);
      const d = Number(q.dead_letter);
      const oldest = Number(q.oldest_waiting_minutes);
      waiting += w;
      failed24h += f;
      deadLetter += d;
      if (oldest > oldestWaitingMinutes) oldestWaitingMinutes = oldest;
      return { name: q.name, waiting: w, running: 0, failed24h: f, deadLetter: d };
    });

    return {
      summary: { waiting, running: 0, failed24h, deadLetter, oldestWaitingMinutes },
      queues: mappedQueues,
      recentFailures: recentFailures.map((row) => ({
        job: row.event_name,
        tenant: row.gym_id ?? 'global',
        time: toIso(row.occurred_at),
        reason: sanitizeFailureReason(row.last_error),
      })),
    };
  },
};
