// RESPONSIBILITY: Coordinates UTC date window resolution, parallel SQL reads, and honest SaaS KPI mapping (Rules 12, 122).
// FLOW: QueryController -> QueryService -> window resolver + ReadRepository -> SuperadminAnalyticsDashboardMapper.

import { Injectable } from '@nestjs/common';

import { SuperadminAnalyticsDashboardMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-mappers/superadmin-analytics-dashboard.mapper';
import { SuperadminAnalyticsDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-repositories/superadmin-analytics-dashboard-read.repository';
import { resolveAnalyticsUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-window.utils';

import type { SuperadminAnalyticsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-dto/superadmin-analytics-dashboard-query.dto';
import type { AnalyticsApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

/** Read-only service computing live Superadmin SaaS revenue analytics directly from PostgreSQL. */
@Injectable()
export class SuperadminAnalyticsDashboardQueryService {
  constructor(private readonly readRepo: SuperadminAnalyticsDashboardReadRepository) {}

  /** Computes current/previous window SaaS KPIs, monthly series, and plan revenue breakdown. */
  async getRevenueMetrics(query: SuperadminAnalyticsQueryDto): Promise<AnalyticsApiDataWire> {
    const timeRange = query.timeRange ?? 'this_month';
    const meta = await this.readRepo.getMetaBounds();
    const window = resolveAnalyticsUtcWindow(
      timeRange,
      query.customStart,
      query.customEnd,
      new Date(),
      meta.earliestSubMonth,
    );

    const [current, previous, monthlyRows, planRows] = await Promise.all([
      this.readRepo.getWindowSummary(meta.currency, window.rangeStart, window.rangeEnd),
      this.readRepo.getWindowSummary(meta.currency, window.prevStart, window.prevEnd),
      this.readRepo.getMonthlySeries(meta.currency, window.seriesStart, window.rangeEnd),
      this.readRepo.getPlanRevenue(meta.currency, window.rangeStart, window.rangeEnd),
    ]);

    return SuperadminAnalyticsDashboardMapper.toWire(
      SuperadminAnalyticsDashboardMapper.toDomain({
        currency: meta.currency,
        current,
        previous,
        monthlyRows,
        planRows,
      }),
    );
  }
}
