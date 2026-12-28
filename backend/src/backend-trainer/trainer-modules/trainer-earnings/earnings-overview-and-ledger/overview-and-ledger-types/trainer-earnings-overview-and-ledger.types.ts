// RESPONSIBILITY: Owns strict TypeScript wire, DB row, and command envelope types for earnings-overview-and-ledger (Rules 62, 109).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type {
  TrainerEarningsEntryType,
  TrainerEarningsPayoutStatus,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawEarningsStaffRow {
  id: string;
  primary_branch_id: string;
  currency: string;
  has_bank_account: boolean;
}

export interface RawEarningsKpiRow {
  total_earnings_minor: string | number;
  pending_payouts_minor: string | number;
  currency: string | null;
}

export interface RawPayrollPendingRow {
  id: string;
  period_month: string;
  pending_minor: string | number;
  currency: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID';
}

export interface RawPayrollHistoryRow {
  id: string;
  period_month: string;
  total_minor: string | number;
  paid_minor: string | number;
  pending_minor: string | number;
  currency: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID';
  paid_at: string | Date | null;
  reference_code: string | null;
  created_at: string | Date;
}

export interface TrainerEarningsKpisWire {
  totalEarnings: number;
  currency: string;
  pendingPayouts: number;
  sessionsCompleted: number;
  commissionRate: number;
  taxDeduction: number;
  bankAccount?: string;
}

export interface TrainerEarningsPendingPayoutWire {
  id: string;
  period: string;
  amount: number;
  currency: string;
  status: TrainerEarningsPayoutStatus;
  dueDate: string;
}

export interface TrainerEarningsHistoryRowWire {
  id: string;
  date: string;
  type: TrainerEarningsEntryType;
  description: string;
  amount: number;
  currency: string;
  status: TrainerEarningsPayoutStatus;
  tdsDeducted?: number;
  netPayout?: number;
  invoiceNumber?: string;
}

export interface TrainerEarningsDataWire {
  kpis: TrainerEarningsKpisWire;
  pendingPayouts: TrainerEarningsPendingPayoutWire[];
  history: TrainerEarningsHistoryRowWire[];
  historyTotal: number;
  historyPage: number;
  historyLimit: number;
  totalPages: number;
}

export interface TrainerEarningsPaginatedResult<T> {
  data: T;
  meta: PaginationMeta;
  message: string;
}

export interface TrainerEarningsSimpleResult<T> {
  data: T;
  message: string;
}

export type TrainerEarningsCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

export interface TrainerEarningsCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerEarningsCommandEnvelope<T>;
}

export interface InsertSalaryAdvanceInput {
  gymId: string;
  branchId: string;
  staffId: string;
  amountMinor: number;
  currency: string;
  reason: string;
  notes: string;
  recordedByUserId: string;
}
