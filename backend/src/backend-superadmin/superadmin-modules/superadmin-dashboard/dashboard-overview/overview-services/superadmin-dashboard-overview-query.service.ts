// RESPONSIBILITY: Coordinates UTC date window resolution, parallel SQL reads, and pure domain mapping (Rules 48, 80, 89).
// FLOW: QueryController -> QueryService -> ReadRepository + SeriesRepository -> Mapper -> Wire DTO.

import { Injectable } from '@nestjs/common';

import { DASHBOARD_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';
import { resolveDashboardUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-domain/superadmin-dashboard-overview-window.utils';
import {
  mapDashboardDomainToWire,
  toDashboardDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview.mapper';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository';
import { SuperadminDashboardOverviewSeriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-series.repository';

import type { SuperadminDashboardOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-dto/superadmin-dashboard-overview-query.dto';
import type { SuperadminDashboardApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

/** Read-only CQRS service powering GET /superadmin/dashboard and /superadmin/dashboard/metrics. */
@Injectable()
export class SuperadminDashboardOverviewQueryService {
  constructor(
    private readonly readRepo: SuperadminDashboardOverviewReadRepository,
    private readonly seriesRepo: SuperadminDashboardOverviewSeriesRepository,
  ) {}

  /**
   * Computes live SaaS overview metrics, charts, and recent tenant onboardings.
   * @param query - Validated preset range, optional custom dates, and format parameter.
   * @returns Wire payload conforming 1:1 to FE SuperadminDashboardApiDataSchema.
   */
  async getDashboard(
    query: SuperadminDashboardOverviewQueryDto,
  ): Promise<SuperadminDashboardApiDataWire> {
    const counts = await this.readRepo.getCountsAndMeta(DASHBOARD_LIMITS.DEFAULT_CURRENCY);
    const currency = counts.currency?.trim().toUpperCase() || DASHBOARD_LIMITS.DEFAULT_CURRENCY;
    const earliest = counts.earliest_start
      ? counts.earliest_start instanceof Date
        ? counts.earliest_start
        : new Date(counts.earliest_start)
      : null;
    const window = resolveDashboardUtcWindow(
      query.range ?? 'this_month',
      query.startDate,
      query.endDate,
      new Date(),
      earliest,
    );

    const [currentRev, previousRev, recentRows, tierRows, geoRows] = await Promise.all([
      this.readRepo.getWindowRevenue(currency, window.rangeStart, window.rangeEnd),
      this.readRepo.getWindowRevenue(currency, window.prevStart, window.prevEnd),
      this.readRepo.getRecentOnboards(),
      this.seriesRepo.getTierRevenue(currency, window.rangeStart, window.rangeEnd),
      this.seriesRepo.getGeoRevenue(currency, window.rangeStart, window.rangeEnd),
    ]);

    const hasActiveSubs = Number(currentRev.active_paying_tenants) > 0 || earliest !== null;
    const hasGyms = Number(counts.total_gyms) > 0;
    const [revenueRows, growthRows] = await Promise.all([
      this.seriesRepo.getRevenueSeries(
        currency,
        window.seriesStart,
        window.rangeEnd,
        hasActiveSubs,
      ),
      this.seriesRepo.getGrowthSeries(window.seriesStart, window.rangeEnd, hasGyms),
    ]);

    return mapDashboardDomainToWire(
      toDashboardDomainModel({
        counts,
        currentRev,
        previousRev,
        revenueRows,
        growthRows,
        tierRows,
        geoRows,
        recentRows,
      }),
    );
  }
}
