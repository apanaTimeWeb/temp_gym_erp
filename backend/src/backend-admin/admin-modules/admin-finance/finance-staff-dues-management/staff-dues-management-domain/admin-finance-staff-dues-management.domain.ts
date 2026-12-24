// RESPONSIBILITY: Pure FIFO due-settlement allocator and Rule 109 validators (zero ORM deps).
// FLOW: Orchestrator -> planFifoDueSettlement() -> WriteRepo applies allocations atomically.

import {
  STAFF_DUES_LIMITS,
  STAFF_DUES_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import {
  StaffDuesExceedsBalanceException,
  StaffDuesInvalidAmountException,
  StaffDuesInvalidCurrencyException,
  StaffDuesInvalidDateException,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-exceptions/admin-finance-staff-dues-management.exceptions';
import { StaffDueStatus } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

import type {
  DueAllocationItem,
  LockedOpenDueRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-types/admin-finance-staff-dues-management.types';

export function assertDuePaymentAmount(raw: number): number {
  if (!Number.isSafeInteger(raw) || raw <= 0 || raw > STAFF_DUES_LIMITS.MAX_SAFE_MINOR) {
    throw new StaffDuesInvalidAmountException();
  }
  return raw;
}

export function assertDueCurrency(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!STAFF_DUES_PATTERNS.ISO_CURRENCY.test(code)) throw new StaffDuesInvalidCurrencyException();
  return code;
}

export function parseDuePaymentDate(raw: string | undefined): Date {
  if (!raw) return new Date();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) throw new StaffDuesInvalidDateException();
  return d;
}

export interface FifoSettlementPlan {
  readonly allocations: DueAllocationItem[];
  readonly totalDueRemainingBefore: number;
  readonly totalDueRemainingAfter: number;
}

/** Allocates a due payment across locked open/partial rows FIFO; rejects any overpayment (400). */
export function planFifoDueSettlement(
  lockedRows: readonly LockedOpenDueRow[],
  paymentMinor: number,
): FifoSettlementPlan {
  const totalBefore = lockedRows.reduce((sum, r) => sum + Math.max(0, r.dueMinor - r.settledMinor), 0);
  if (paymentMinor > totalBefore) throw new StaffDuesExceedsBalanceException();

  let remaining = paymentMinor;
  const allocations: DueAllocationItem[] = [];
  for (const row of lockedRows) {
    if (remaining <= 0) break;
    const rowOpen = Math.max(0, row.dueMinor - row.settledMinor);
    if (rowOpen === 0) continue;
    const apply = Math.min(remaining, rowOpen);
    const newSettled = row.settledMinor + apply;
    allocations.push({
      dueId: row.id,
      branchId: row.branchId,
      appliedMinor: apply,
      newSettledMinor: newSettled,
      newStatus: newSettled === row.dueMinor ? StaffDueStatus.SETTLED : StaffDueStatus.PARTIAL,
    });
    remaining -= apply;
  }

  return {
    allocations,
    totalDueRemainingBefore: totalBefore,
    totalDueRemainingAfter: totalBefore - paymentMinor,
  };
}
