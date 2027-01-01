// RESPONSIBILITY: Pure mappers converting raw TENANT_DB member rows into masked list/detail wire DTOs (Rules 35, 39B, 53, 95, 109).
// FLOW: ReadRepository -> mapMemberRowToListWire / mapMemberRowToDetailWire -> QueryService (zero raw entity/ciphertext leaks).

import { maskEmail } from '@/core/utils/sanitization.utils';

import { MEMBERS_DIR_LIMITS } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import {
  formatCivilDate,
  maskAadhaarTrailingFour,
  maskMemberPhone,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain';

import type {
  AdminMembersSummaryWire,
  AdminMemberWire,
  RawMemberRow,
  RawMembersSummaryRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

function normalizeGenderWire(raw: string | null): string {
  return raw ? raw.trim().toUpperCase() : '';
}

function toSafeIso(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toNonNegativeInt(raw: string | number | null | undefined): number {
  const num = Number(raw ?? 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.trunc(num);
}

/** Maps a member row for paginated list views (masks phone/email; omits Aadhaar/address/medical/emergency PII). */
export function mapMemberRowToListWire(row: RawMemberRow): AdminMemberWire {
  const pendingMinor = toNonNegativeInt(row.cached_due_minor);
  const lastCheckIn = toSafeIso(row.last_check_in);
  return {
    id: row.id,
    memberCode: row.member_code,
    name: row.full_name,
    email: row.email ? maskEmail(row.email) : '',
    phone: maskMemberPhone(row.phone),
    branchId: row.branch_id,
    branchName: row.branch_name,
    planName: row.plan_name ?? '',
    status: row.status,
    joinDate: formatCivilDate(row.join_date) || formatCivilDate(row.created_at),
    expiryDate: formatCivilDate(row.expiry_date),
    pendingAmountMinor: pendingMinor,
    pendingAmount: pendingMinor,
    currency: row.currency || MEMBERS_DIR_LIMITS.DEFAULT_CURRENCY,
    gender: normalizeGenderWire(row.gender),
    ...(row.referral_source ? { referralSource: row.referral_source } : {}),
    ...(row.photo_url ? { photo: row.photo_url } : {}),
    ...(lastCheckIn ? { lastCheckIn } : {}),
    totalVisits: toNonNegativeInt(row.total_visits),
    ...(row.assigned_trainer_name ? { assignedTrainerName: row.assigned_trainer_name } : {}),
    isPT: Boolean(row.is_pt),
    isBlacklisted: Boolean(row.is_blacklisted),
    ...(row.blacklist_reason ? { blacklistReason: row.blacklist_reason } : {}),
  };
}

/** Maps a member row for single-profile drawer views (contact visible per forbidden.md §2; Aadhaar always masked). */
export function mapMemberRowToDetailWire(
  row: RawMemberRow,
  decrypt: (ciphertext: string) => string,
): AdminMemberWire {
  const base = mapMemberRowToListWire(row);
  const dateOfBirth = formatCivilDate(row.date_of_birth);
  const aadhaar = row.aadhaar_encrypted
    ? maskAadhaarTrailingFour(decrypt(row.aadhaar_encrypted))
    : undefined;
  const hasEmergency = Boolean(row.emergency_contact_name || row.emergency_contact_phone);

  return {
    ...base,
    email: row.email ?? '',
    phone: row.phone,
    ...(dateOfBirth ? { dateOfBirth } : {}),
    ...(row.address ? { address: row.address } : {}),
    ...(row.blood_group ? { bloodGroup: row.blood_group } : {}),
    ...(aadhaar ? { aadhaar } : {}),
    ...(row.medical_history ? { medicalHistory: row.medical_history } : {}),
    ...(hasEmergency
      ? {
          emergencyContact: {
            name: row.emergency_contact_name ?? '',
            phone: row.emergency_contact_phone ?? '',
          },
        }
      : {}),
  };
}

/** Maps raw summary aggregate row into Rule 109 compliant KPI response wire DTO. */
export function mapMembersSummaryRowToWire(row: RawMembersSummaryRow): AdminMembersSummaryWire {
  const totalOutstandingMinor = toNonNegativeInt(row.total_outstanding_minor);
  const distinctCurrencies = toNonNegativeInt(row.distinct_currencies);
  return {
    totalMembers: toNonNegativeInt(row.total_members),
    activeMembers: toNonNegativeInt(row.active_members),
    expiredMembers: toNonNegativeInt(row.expired_members),
    pendingMembers: toNonNegativeInt(row.pending_members),
    expiringThisWeek: toNonNegativeInt(row.expiring_this_week),
    expiringThisMonth: toNonNegativeInt(row.expiring_this_month),
    totalOutstandingMinor,
    totalOutstanding: totalOutstandingMinor,
    currency: row.primary_currency || MEMBERS_DIR_LIMITS.DEFAULT_CURRENCY,
    hasMixedCurrencies: distinctCurrencies > 1,
    newThisMonth: toNonNegativeInt(row.new_this_month),
  };
}
