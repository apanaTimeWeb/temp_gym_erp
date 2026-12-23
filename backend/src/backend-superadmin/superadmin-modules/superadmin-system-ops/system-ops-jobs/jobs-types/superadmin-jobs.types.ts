// RESPONSIBILITY: Raw DB row interfaces and frozen wire contract types for system-ops-jobs (Rules 28, 89).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE Zod schemas.

import type { BackgroundJobStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';
import type { OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import type { HttpStatus } from '@nestjs/common';

/** Raw SQL row returned by MASTER_DB.events_outbox. */
export interface RawOutboxJobRow {
  readonly id: string;
  readonly event_name: string;
  readonly gym_id: string | null;
  readonly status: OutboxEventStatus;
  readonly attempts: number;
  readonly last_error: string | null;
  readonly payload: Record<string, unknown> | null;
  readonly occurred_at: Date | string;
  readonly published_at: Date | string | null;
  readonly created_at: Date | string;
}

/** Raw SQL aggregate row per event-name queue prefix. */
export interface RawQueueHealthRow {
  readonly name: string;
  readonly waiting: number;
  readonly failed_24h: number;
  readonly dead_letter: number;
  readonly oldest_waiting_minutes: number;
}

/** Frozen FE BackgroundJobSchema wire payload. */
export interface BackgroundJobWire {
  readonly id: string;
  readonly queueName: string;
  readonly jobName: string;
  readonly status: BackgroundJobStatus;
  readonly attempts: number;
  readonly error?: string;
  readonly createdAt: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
  readonly payload?: unknown;
}

/** Frozen FE SuperadminSystemOpsJobsV1DataSchema wire payload. */
export interface QueueHealthWire {
  readonly summary: {
    readonly waiting: number;
    readonly running: number;
    readonly failed24h: number;
    readonly deadLetter: number;
    readonly oldestWaitingMinutes: number;
  };
  readonly queues: Array<{
    readonly name: string;
    readonly waiting: number;
    readonly running: number;
    readonly failed24h: number;
    readonly deadLetter: number;
  }>;
  readonly recentFailures: Array<{
    readonly job: string;
    readonly tenant: string;
    readonly time: string;
    readonly reason: string;
  }>;
}

/** Canonical server pagination metadata (Rule 94). */
export interface JobsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

/** Canonical envelope wrapper returned by idempotent job mutations. */
export interface IdempotentJobResult<T> {
  readonly statusCode: HttpStatus;
  readonly replayed: boolean;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
