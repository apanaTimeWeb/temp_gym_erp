// RESPONSIBILITY: Coordinates UTC window validation, cancellation SQL query, and wire mapping (Rules 12, 122).
// FLOW: QueryController -> QueryService -> window resolver + ReadRepository -> Mapper.

import { Injectable } from '@nestjs/common';

import { SuperadminAnalyticsReportsCancellationsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-mappers/superadmin-analytics-reports-cancellations.mapper';
import { SuperadminAnalyticsReportsCancellationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-repositories/superadmin-analytics-reports-cancellations-read.repository';
import { resolveCancellationUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-window.utils';

import type { SuperadminCancellationsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-dto/superadmin-analytics-reports-cancellations-query.dto';
import type { CancellationsRecordWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';

/** Read-only service returning real platform cancellation ledger rows. */
@Injectable()
export class SuperadminAnalyticsReportsCancellationsQueryService {
  constructor(private readonly readRepo: SuperadminAnalyticsReportsCancellationsReadRepository) {}

  /** Queries cancelled subscriptions inside the resolved UTC window with optional search/plan filters. */
  async listCancellations(
    query: SuperadminCancellationsQueryDto,
  ): Promise<CancellationsRecordWire[]> {
    const preset = query.preset ?? 'THIS_MONTH';
    const window = resolveCancellationUtcWindow(preset, query.startDate, query.endDate);
    const rows = await this.readRepo.listCancellations({
      rangeStart: window.rangeStart,
      rangeEnd: window.rangeEnd,
      search: query.search && query.search.length > 0 ? query.search : undefined,
      plan: query.plan && query.plan.length > 0 ? query.plan : undefined,
    });

    return rows.map((row) =>
      SuperadminAnalyticsReportsCancellationsMapper.toWire(
        SuperadminAnalyticsReportsCancellationsMapper.toDomain(row),
      ),
    );
  }
}
