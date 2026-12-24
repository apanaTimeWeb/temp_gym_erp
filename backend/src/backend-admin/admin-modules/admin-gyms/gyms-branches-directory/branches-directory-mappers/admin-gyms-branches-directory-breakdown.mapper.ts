// RESPONSIBILITY: Maps raw SQL breakdown rows (revenue, expense, staff, member) into pure domain items and DTOs (Rules 75, 89, 109).
// FLOW: AdminGymsBranchesDirectoryMapper -> breakdown mapping helpers -> domain/DTO arrays.

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchMemberDirectoryStatus,
  BranchStaffDirectoryStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

import type {
  BranchExpenseLineDomain,
  BranchRevenueLineDomain,
  BranchStaffMemberDomain,
  BranchStudentMemberDomain,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-domain/admin-gyms-branches-directory.domain';
import type {
  AdminGymsBranchesExpenseItemDto,
  AdminGymsBranchesRevenueItemDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-breakdown-response.dto';
import type {
  RawBranchExpenseItemRow,
  RawBranchRevenueItemRow,
  RawBranchStaffItemRow,
  RawBranchStudentItemRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

/** Parses PostgreSQL bigint-as-string minor-unit integers safely without floating-point coercion. */
export function parseBranchMinorUnits(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

function normalizeStaffStatus(raw: string): BranchStaffDirectoryStatus {
  if (raw === BranchStaffDirectoryStatus.ON_LEAVE) return BranchStaffDirectoryStatus.ON_LEAVE;
  if (raw === BranchStaffDirectoryStatus.INACTIVE) return BranchStaffDirectoryStatus.INACTIVE;
  return BranchStaffDirectoryStatus.ACTIVE;
}

function normalizeMemberStatus(raw: string): BranchMemberDirectoryStatus {
  if (raw === BranchMemberDirectoryStatus.FROZEN) return BranchMemberDirectoryStatus.FROZEN;
  if (raw === BranchMemberDirectoryStatus.EXPIRED) return BranchMemberDirectoryStatus.EXPIRED;
  if (raw === BranchMemberDirectoryStatus.INACTIVE) return BranchMemberDirectoryStatus.INACTIVE;
  return BranchMemberDirectoryStatus.ACTIVE;
}

/** Converts raw revenue SQL rows into pure domain models. */
export function mapRevenueRowsToDomain(
  rows: readonly RawBranchRevenueItemRow[],
): BranchRevenueLineDomain[] {
  return rows.map((item) => ({
    id: item.id,
    label: item.reference_code?.trim() || BRANCH_DIRECTORY_LIMITS.DEFAULT_PAYMENT_LABEL,
    amountMinor: parseBranchMinorUnits(item.amount_minor),
    currency: item.currency.trim().toUpperCase(),
    method: item.method,
    date: item.tx_date,
  }));
}

/** Converts raw expense SQL rows into pure domain models. */
export function mapExpenseRowsToDomain(
  rows: readonly RawBranchExpenseItemRow[],
): BranchExpenseLineDomain[] {
  return rows.map((item) => ({
    id: item.id,
    label: item.title,
    amountMinor: parseBranchMinorUnits(item.amount_minor),
    currency: item.currency.trim().toUpperCase(),
    category: item.category,
    date: item.expense_date,
  }));
}

/** Converts raw staff SQL rows into pure domain models. */
export function mapStaffRowsToDomain(
  rows: readonly RawBranchStaffItemRow[],
): BranchStaffMemberDomain[] {
  return rows.map((item) => ({
    id: item.id,
    name: item.full_name,
    role: item.designation?.trim() || item.role_code,
    shift:
      item.shift_start && item.shift_end
        ? `${item.shift_start}-${item.shift_end}`
        : BRANCH_DIRECTORY_LIMITS.DEFAULT_SHIFT_LABEL,
    status: normalizeStaffStatus(item.status),
  }));
}

/** Converts raw member SQL rows into pure domain models. */
export function mapStudentRowsToDomain(
  rows: readonly RawBranchStudentItemRow[],
): BranchStudentMemberDomain[] {
  return rows.map((item) => ({
    id: item.id,
    name: item.full_name,
    plan: item.plan_name?.trim() || BRANCH_DIRECTORY_LIMITS.DEFAULT_PLAN_LABEL,
    status: normalizeMemberStatus(item.status),
    joinDate: item.join_date,
  }));
}

/** Projects revenue domain items to API response DTOs. */
export function mapRevenueDomainToDto(
  items: readonly BranchRevenueLineDomain[],
): AdminGymsBranchesRevenueItemDto[] {
  return items.map((i) => ({
    id: i.id, label: i.label, amount: i.amountMinor, currency: i.currency, method: i.method, date: i.date,
  }));
}

/** Projects expense domain items to API response DTOs. */
export function mapExpenseDomainToDto(
  items: readonly BranchExpenseLineDomain[],
): AdminGymsBranchesExpenseItemDto[] {
  return items.map((i) => ({
    id: i.id, label: i.label, amount: i.amountMinor, currency: i.currency, category: i.category, date: i.date,
  }));
}
