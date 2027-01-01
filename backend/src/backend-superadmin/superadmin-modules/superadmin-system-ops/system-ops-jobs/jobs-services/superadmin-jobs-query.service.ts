// RESPONSIBILITY: CQRS read service returning paginated background jobs and queue health posture (Rules 75, 94, 113).
// FLOW: QueryController -> SuperadminJobsQueryService -> ReadRepository -> Mapper -> { data, meta } / QueueHealthWire.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { JOBS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { SuperadminJobsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-mappers/superadmin-jobs.mapper';
import { SuperadminJobsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-read.repository';

import type { SuperadminJobsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-dto/superadmin-jobs.dto';
import type {
  BackgroundJobWire,
  JobsPaginationMeta,
  QueueHealthWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

/** Read service translating events_outbox queries into frozen FE wire contracts. */
@Injectable()
export class SuperadminJobsQueryService {
  constructor(private readonly readRepo: SuperadminJobsReadRepository) {}

  /** Returns `{ data, meta }` matching ResponseInterceptor so JSON wire `data` is BackgroundJob[]. */
  async listJobs(
    query: SuperadminJobsListQueryDto,
  ): Promise<{ data: BackgroundJobWire[]; meta: JobsPaginationMeta; message: string }> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? JOBS_LIMITS.DEFAULT_PAGE_SIZE, JOBS_LIMITS.MAX_PAGE_SIZE);
    const { items, total } = await this.readRepo.listJobs({
      page,
      limit,
      status: query.status,
      queue: query.queue,
    });
    const baseMeta = buildPaginationMeta(total, page, limit);
    const totalPages = Math.max(1, baseMeta.totalPages);
    return {
      data: items.map((row) => SuperadminJobsMapper.toJobWire(row)),
      meta: {
        ...baseMeta,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      message: 'Background jobs loaded.',
    };
  }

  /** Returns live queue-health aggregates and recent non-cancelled failed events. */
  async getQueueHealth(): Promise<QueueHealthWire> {
    const [queues, recentFailures] = await Promise.all([
      this.readRepo.getQueueHealthAggregates(),
      this.readRepo.listRecentFailures(JOBS_LIMITS.MAX_RECENT_FAILURES),
    ]);
    return SuperadminJobsMapper.toQueueHealthWire(queues, recentFailures);
  }
}
