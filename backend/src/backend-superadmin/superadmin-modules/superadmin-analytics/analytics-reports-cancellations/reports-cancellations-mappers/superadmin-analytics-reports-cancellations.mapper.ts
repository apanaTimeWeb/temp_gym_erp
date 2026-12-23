// RESPONSIBILITY: Pure mapper converting RawCancellationReportRow <-> DomainModel <-> CancellationsRecordWire (Rules 89, 122).
// FLOW: ReadRepository -> Mapper -> exact CancellationsRecordSchema fields without inventing fake reasons.

import type { CancellationReportDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-domain/superadmin-analytics-reports-cancellations.domain';
import type {
  CancellationsRecordWire,
  RawCancellationReportRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';

/** Pure mapper aligning MASTER_DB cancellation rows with FE CancellationsRecordSchema 1:1. */
export class SuperadminAnalyticsReportsCancellationsMapper {
  /** Converts raw SQL row into framework-free domain snapshot. */
  static toDomain(row: RawCancellationReportRow): CancellationReportDomainModel {
    const cancelledAt =
      row.cancelled_at instanceof Date ? row.cancelled_at : new Date(row.cancelled_at);
    return {
      id: row.id,
      gymName: row.gym_name?.trim() || 'Deleted Gym',
      ownerName: row.owner_name?.trim() || 'Unknown Owner',
      plan: row.plan_name?.trim() || row.plan_label?.trim() || 'Unknown',
      cancelledDate: cancelledAt.toISOString().slice(0, 10),
      reason: row.reason?.trim() || 'Not specified',
      mrrMinor: Math.max(0, Math.round(Number(row.mrr_minor))),
      daysActive: Math.max(0, Math.trunc(Number(row.days_active))),
    };
  }

  /** Serializes domain model to exact CancellationsRecordSchema wire payload. */
  static toWire(model: CancellationReportDomainModel): CancellationsRecordWire {
    return {
      id: model.id,
      gymName: model.gymName,
      ownerName: model.ownerName,
      plan: model.plan,
      cancelledAt: model.cancelledDate,
      reason: model.reason,
      mrr: model.mrrMinor,
      daysActive: model.daysActive,
    };
  }
}
