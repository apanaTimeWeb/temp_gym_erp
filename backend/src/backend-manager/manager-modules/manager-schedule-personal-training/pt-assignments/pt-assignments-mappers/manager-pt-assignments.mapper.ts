// RESPONSIBILITY: Pure SQL/entity -> wire mappers for pt-assignments packages, assignments & workload (Rules 34, 82A, 109).
// FLOW: ReadRepo -> toPtPackageWire() / toPtAssignmentWire() -> ResponseInterceptor.

import type { PtPackageEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-package.entity';
import type {
  PtAssignmentJoinedRow,
  PtAssignmentWire,
  PtPackageWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';

function toDateOnly(value: Date | string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? fallback : value.toISOString().slice(0, 10);
  const str = String(value).trim();
  return str.length >= 10 ? str.slice(0, 10) : fallback;
}

/** Projects PtPackageEntity into exact FE `PtPackage` wire contract (+ ISO-4217 currency). */
export function toPtPackageWire(entity: PtPackageEntity): PtPackageWire {
  return {
    id: entity.id,
    name: entity.name,
    sessionCount: Number(entity.sessionCount),
    durationDays: Number(entity.validityDays),
    price: Number(entity.priceMinor),
    currency: entity.currency,
    description: entity.description ?? '',
  };
}

/** Projects a joined pt_assignments row into exact FE `PtAssignment` wire contract (+ currency & status). */
export function toPtAssignmentWire(row: PtAssignmentJoinedRow): PtAssignmentWire {
  const createdDate = toDateOnly(row.created_at, '1970-01-01');
  const startDate = toDateOnly(row.start_date, createdDate);
  const endDate = toDateOnly(row.end_date, startDate);
  const nextSessionDate = row.next_session_date
    ? toDateOnly(row.next_session_date, startDate)
    : undefined;
  const remaining = Number(row.remaining_sessions);
  const completed = Number(row.completed_sessions);
  const totalSessions = Number(row.total_sessions) || completed + remaining;

  return {
    id: row.id,
    memberId: row.member_id,
    memberName: row.member_name ?? '',
    trainerId: row.trainer_staff_id,
    trainerName: row.trainer_name ?? '',
    packageId: row.package_id,
    packageName: row.package_name ?? '',
    totalSessions,
    completedSessions: completed,
    sessionsRemaining: remaining,
    startDate,
    endDate,
    ...(nextSessionDate ? { nextSessionDate } : {}),
    paymentStatus: row.payment_status,
    amountPaid: Number(row.amount_paid_minor),
    totalAmount: Number(row.price_minor),
    currency: row.currency,
    status: row.status,
  };
}
