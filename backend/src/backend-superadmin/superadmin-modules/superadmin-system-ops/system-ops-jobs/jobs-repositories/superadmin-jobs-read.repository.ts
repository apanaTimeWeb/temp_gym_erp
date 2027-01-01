// RESPONSIBILITY: Read-only parameterized PostgreSQL queries against MASTER_DB.events_outbox for system-ops-jobs (Rules 28, 39A, 94, 99).
// FLOW: QueryService -> SuperadminJobsReadRepository -> MASTER_DB.events_outbox (BaseImmutableEntity; zero deleted_at).

import { Injectable } from '@nestjs/common';

import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  JOBS_CANCELLED_SENTINEL,
  JOBS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { BackgroundJobFilterStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';

import type {
  RawOutboxJobRow,
  RawQueueHealthRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

const JOB_SELECT_COLUMNS = `
  "id",
  "event_name",
  "gym_id",
  "status",
  "attempts",
  "last_error",
  "payload",
  "occurred_at",
  "published_at",
  "created_at"
`;

/** Parameterized read repository projecting events_outbox records into background-job views. */
@Injectable()
export class SuperadminJobsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists paginated outbox job rows matching optional status and lowercase queue filters. */
  async listJobs(params: {
    readonly page: number;
    readonly limit: number;
    readonly status?: BackgroundJobFilterStatus;
    readonly queue?: string;
  }): Promise<{ items: RawOutboxJobRow[]; total: number }> {
    if (params.status === BackgroundJobFilterStatus.ACTIVE) {
      // events_outbox has no in-flight ACTIVE state; return empty truthfully without fabricating rows.
      return { items: [], total: 0 };
    }

    const conditions: string[] = [];
    const values: unknown[] = [];

    if (params.status && params.status !== BackgroundJobFilterStatus.ALL) {
      if (params.status === BackgroundJobFilterStatus.COMPLETED) {
        values.push(OutboxEventStatus.PUBLISHED);
        conditions.push(`"status" = $${values.length}::events_outbox_status_enum`);
      } else if (params.status === BackgroundJobFilterStatus.DELAYED) {
        values.push(OutboxEventStatus.PENDING);
        conditions.push(`"status" = $${values.length}::events_outbox_status_enum`);
      } else if (params.status === BackgroundJobFilterStatus.CANCELLED) {
        values.push(OutboxEventStatus.FAILED);
        values.push(JOBS_CANCELLED_SENTINEL);
        conditions.push(
          `"status" = $${values.length - 1}::events_outbox_status_enum AND "last_error" = $${values.length}::text`,
        );
      } else if (params.status === BackgroundJobFilterStatus.FAILED) {
        values.push(OutboxEventStatus.FAILED);
        values.push(JOBS_CANCELLED_SENTINEL);
        conditions.push(
          `"status" = $${values.length - 1}::events_outbox_status_enum AND COALESCE("last_error", '') <> $${values.length}::text`,
        );
      }
    }

    if (params.queue) {
      values.push(params.queue);
      conditions.push(`LOWER(SPLIT_PART("event_name", '.', 1)) = $${values.length}::text`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (params.page - 1) * params.limit;
    const dataSource = await this.masterDb.getDataSource();

    const countRows = (await dataSource.query(
      `SELECT COUNT(*)::int AS "total" FROM "events_outbox" ${whereClause}`,
      values,
    )) as Array<{ total: number }>;

    const dataValues = [...values, params.limit, offset];
    const items = (await dataSource.query(
      `SELECT ${JOB_SELECT_COLUMNS}
       FROM "events_outbox"
       ${whereClause}
       ORDER BY "created_at" DESC, "id" DESC
       LIMIT $${dataValues.length - 1}::int
       OFFSET $${dataValues.length}::int`,
      dataValues,
    )) as RawOutboxJobRow[];

    return { items, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Finds a single events_outbox row by UUID for read inspection. */
  async findById(jobId: string): Promise<RawOutboxJobRow | null> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT ${JOB_SELECT_COLUMNS}
       FROM "events_outbox"
       WHERE "id" = $1::uuid
       LIMIT 1`,
      [jobId],
    )) as RawOutboxJobRow[];
    return rows[0] ?? null;
  }

  /** Aggregates queue-level waiting, 24h failures, dead-letter (>=3 attempts), and oldest wait minutes. */
  async getQueueHealthAggregates(): Promise<RawQueueHealthRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    return (await dataSource.query(
      `SELECT
         COALESCE(NULLIF(LOWER(SPLIT_PART("event_name", '.', 1)), ''), 'default') AS "name",
         COUNT(*) FILTER (WHERE "status" = $1::events_outbox_status_enum)::int AS "waiting",
         COUNT(*) FILTER (
           WHERE "status" = $2::events_outbox_status_enum
             AND COALESCE("last_error", '') <> $3::text
             AND "occurred_at" >= now() - interval '24 hours'
         )::int AS "failed_24h",
         COUNT(*) FILTER (
           WHERE "status" = $2::events_outbox_status_enum
             AND COALESCE("last_error", '') <> $3::text
             AND "attempts" >= 3
         )::int AS "dead_letter",
         COALESCE(
           FLOOR(
             EXTRACT(
               EPOCH FROM (
                 now() - MIN("occurred_at") FILTER (WHERE "status" = $1::events_outbox_status_enum)
               )
             ) / 60
           ),
           0
         )::int AS "oldest_waiting_minutes"
       FROM "events_outbox"
       GROUP BY 1
       ORDER BY 1 ASC`,
      [OutboxEventStatus.PENDING, OutboxEventStatus.FAILED, JOBS_CANCELLED_SENTINEL],
    )) as RawQueueHealthRow[];
  }

  /** Returns most recent non-cancelled failed events for actionable operator inspection. */
  async listRecentFailures(
    limit: number = JOBS_LIMITS.MAX_RECENT_FAILURES,
  ): Promise<RawOutboxJobRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    return (await dataSource.query(
      `SELECT ${JOB_SELECT_COLUMNS}
       FROM "events_outbox"
       WHERE "status" = $1::events_outbox_status_enum
         AND COALESCE("last_error", '') <> $2::text
       ORDER BY "occurred_at" DESC, "id" DESC
       LIMIT $3::int`,
      [OutboxEventStatus.FAILED, JOBS_CANCELLED_SENTINEL, limit],
    )) as RawOutboxJobRow[];
  }
}
