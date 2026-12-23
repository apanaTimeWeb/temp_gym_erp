// RESPONSIBILITY: Coordinates UTC window resolution, currency-safe monthly SQL aggregation, empty-window handling, and wire mapping (Rules 12, 122).
// FLOW: QueryController -> QueryService -> window resolver + ReadRepository -> Mapper.

import { Injectable } from '@nestjs/common';

import { SuperadminAnalyticsReportsCenterMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-mappers/superadmin-analytics-reports-center.mapper';
import { SuperadminAnalyticsReportsCenterReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-repositories/superadmin-analytics-reports-center-read.repository';
import { resolveRevenueUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-window.utils';

import type { SuperadminReportsRevenueQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-dto/superadmin-analytics-reports-center-query.dto';
import type { RevenueRowWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

/** Read-only service returning real monthly SaaS revenue report rows in dominant active currency. */
@Injectable()
export class SuperadminAnalyticsReportsCenterQueryService {
  constructor(private readonly readRepo: SuperadminAnalyticsReportsCenterReadRepository) {}

  /** Queries monthly revenue rows; returns genuine [] when selected window has zero activity. */
  async listRevenueReport(query: SuperadminReportsRevenueQueryDto): Promise<RevenueRowWire[]> {
    const preset = query.preset ?? 'THIS_MONTH';
    const window = resolveRevenueUtcWindow(preset, query.startDate, query.endDate);
    const currency = await this.readRepo.getDominantCurrency();
    const rawRows = await this.readRepo.getMonthlyRevenueSeries(
      currency,
      window.seriesStart,
      window.rangeEnd,
    );

    const mapped = rawRows.map((row) =>
      SuperadminAnalyticsReportsCenterMapper.toWire(
        SuperadminAnalyticsReportsCenterMapper.toDomain(row),
      ),
    );

    const hasActivity = mapped.some(
      (row) =>
        row.mrr !== 0 ||
        row.newRevenue !== 0 ||
        row.cancelledRevenue !== 0 ||
        row.tenantCount !== 0,
    );
    return hasActivity ? mapped : [];
  }
}
