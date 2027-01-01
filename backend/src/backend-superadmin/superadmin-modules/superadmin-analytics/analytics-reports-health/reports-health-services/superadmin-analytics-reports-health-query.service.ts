// RESPONSIBILITY: Coordinates UTC bounds validation, tenant health SQL query, scoring, and risk-first sorting (Rules 12, 89).
// FLOW: QueryController -> QueryService -> window resolver + ReadRepository -> Mapper -> score ASC sort.

import { Injectable } from '@nestjs/common';

import { SuperadminAnalyticsReportsHealthMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-mappers/superadmin-analytics-reports-health.mapper';
import { SuperadminAnalyticsReportsHealthReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-repositories/superadmin-analytics-reports-health-read.repository';
import { resolveHealthDateBounds } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-window.utils';

import type { SuperadminHealthReportQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-dto/superadmin-analytics-reports-health-query.dto';
import type { TenantHealthScoreWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';

/** Read-only service returning real scored tenant health records sorted riskiest-first. */
@Injectable()
export class SuperadminAnalyticsReportsHealthQueryService {
  constructor(private readonly readRepo: SuperadminAnalyticsReportsHealthReadRepository) {}

  /** Queries tenant health telemetry inside resolved usage date bounds and sorts ascending by score. */
  async listHealthReports(query: SuperadminHealthReportQueryDto): Promise<TenantHealthScoreWire[]> {
    const preset = query.preset ?? 'THIS_MONTH';
    const bounds = resolveHealthDateBounds(preset, query.startDate, query.endDate);
    const rows = await this.readRepo.listTenantHealth({
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      search: query.search && query.search.length > 0 ? query.search : undefined,
      plan: query.plan && query.plan.length > 0 ? query.plan : undefined,
    });

    const mapped = rows.map((row) =>
      SuperadminAnalyticsReportsHealthMapper.toWire(
        SuperadminAnalyticsReportsHealthMapper.toDomain(row),
      ),
    );
    return mapped.sort((a, b) => a.score - b.score || a.gymName.localeCompare(b.gymName));
  }
}
