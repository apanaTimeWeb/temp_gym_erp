// RESPONSIBILITY: Pure mapper converting RawRevenueReportRow <-> RevenueReportDomainModel <-> RevenueRowWire (Rules 89, 122).
// FLOW: ReadRepository -> Mapper -> exact FE RevenueRowSchema fields preserving signed netRevenue minor units.

import type { RevenueReportDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-domain/superadmin-analytics-reports-center.domain';
import type {
  RawRevenueReportRow,
  RevenueRowWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

/** Pure mapper aligning MASTER_DB monthly revenue rows with FE RevenueRowSchema 1:1. */
export class SuperadminAnalyticsReportsCenterMapper {
  /** Converts raw PostgreSQL bucket row into framework-free domain snapshot. */
  static toDomain(row: RawRevenueReportRow): RevenueReportDomainModel {
    const mrrMinor = Math.max(0, Math.round(Number(row.mrr_minor)));
    const newRevenueMinor = Math.max(0, Math.round(Number(row.new_revenue_minor)));
    const cancelledRevenueMinor = Math.max(0, Math.round(Number(row.cancelled_revenue_minor)));
    return {
      month: row.month_label.trim(),
      mrrMinor,
      newRevenueMinor,
      cancelledRevenueMinor,
      netRevenueMinor: newRevenueMinor - cancelledRevenueMinor,
      tenantCount: Math.max(0, Math.trunc(Number(row.tenant_count))),
    };
  }

  /** Serializes domain model to exact RevenueRowSchema wire contract. */
  static toWire(model: RevenueReportDomainModel): RevenueRowWire {
    return {
      month: model.month,
      mrr: model.mrrMinor,
      newRevenue: model.newRevenueMinor,
      cancelledRevenue: model.cancelledRevenueMinor,
      netRevenue: model.netRevenueMinor,
      tenantCount: model.tenantCount,
    };
  }
}
