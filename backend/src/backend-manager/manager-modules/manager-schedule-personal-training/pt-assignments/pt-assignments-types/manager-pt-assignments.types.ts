// RESPONSIBILITY: Pure TypeScript domain, SQL row, filter & wire contracts for pt-assignments (Rules 0H, 82A, 95, 109).
// FLOW: Domain/Repository/Mapper/Service/Controller share local typed interfaces without circular imports.

import type {
  PtAssignmentStatus,
  PtPaymentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Wire package DTO matching FE `ptPackageSchema` 1:1 (+ ISO-4217 currency). */
export interface PtPackageWire {
  readonly id: string;
  readonly name: string;
  readonly sessionCount: number;
  readonly durationDays: number;
  readonly price: number;
  readonly currency: string;
  readonly description: string;
}

/** Raw SQL row returned by scoped read join on pt_assignments + members + staff + pt_packages. */
export interface PtAssignmentJoinedRow {
  id: string;
  gym_id: string;
  branch_id: string;
  member_id: string;
  member_name: string | null;
  trainer_staff_id: string;
  trainer_name: string | null;
  package_id: string;
  package_name: string | null;
  total_sessions: number | string;
  completed_sessions: number | string;
  remaining_sessions: number | string;
  start_date: string | Date | null;
  end_date: string | Date | null;
  next_session_date: string | Date | null;
  payment_status: PtPaymentStatus;
  amount_paid_minor: number | string;
  price_minor: number | string;
  currency: string;
  status: PtAssignmentStatus;
  created_at: Date | string;
}

/** Wire assignment DTO matching FE `ptAssignmentSchema` 1:1 (+ status & currency). */
export interface PtAssignmentWire {
  readonly id: string;
  readonly memberId: string;
  readonly memberName: string;
  readonly trainerId: string;
  readonly trainerName: string;
  readonly packageId: string;
  readonly packageName: string;
  readonly totalSessions: number;
  readonly completedSessions: number;
  readonly sessionsRemaining: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly nextSessionDate?: string;
  readonly paymentStatus: PtPaymentStatus;
  readonly amountPaid: number;
  readonly totalAmount: number;
  readonly currency: string;
  readonly status: PtAssignmentStatus;
}

/** Wire trainer workload DTO matching FE `ptTrainerWorkloadSchema` 1:1. */
export interface PtTrainerWorkloadWire {
  readonly trainerId: string;
  readonly trainerName: string;
  readonly activeClients: number;
  readonly totalSessionsConducted: number;
  readonly rating: number;
  readonly status: 'Available' | 'Fully Booked';
}

/** Wire KPI aggregate matching FE `ptDashboardKpisSchema` 1:1 (+ currency safety metadata). */
export interface PtDashboardKpisWire {
  readonly totalActiveAssignments: number;
  readonly sessionsScheduledToday: number;
  readonly packagesExpiringSoon: number;
  readonly monthlyPtRevenue: number;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: ReadonlyArray<{
    readonly currency: string;
    readonly revenueMinor: string;
    readonly transactionCount: number;
  }>;
}

/** Paginated list payload matching FE `dataSchema: { assignments, total, page, limit }` + PaginationMeta. */
export interface PtAssignmentListServiceResult {
  readonly data: {
    readonly assignments: PtAssignmentWire[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
  };
  readonly meta: PaginationMeta;
}

/** Filter parameters passed to read repository. */
export interface PtAssignmentListFilter {
  readonly gymId: string;
  readonly branchId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly status?: PtAssignmentStatus;
  readonly trainerId?: string;
}

/** Authoritative read-only member lookup row. */
export interface PtMemberLookup {
  readonly id: string;
  readonly fullName: string;
  readonly status: string;
  readonly isBlacklisted?: boolean;
}

/** Authoritative read-only trainer staff lookup row. */
export interface PtTrainerLookup {
  readonly id: string;
  readonly fullName: string;
  readonly status: string;
}

/** Input contract for atomic outbox + audit_logs persistence. */
export interface PtAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
