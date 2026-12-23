// RESPONSIBILITY: Pure mapper converting RawPlatformAffiliateRow <-> AffiliateDomainModel <-> AffiliateWireItem (Rules 35, 53, 89).
// FLOW: Repositories/Services -> SuperadminAffiliatesMapper -> masks bank details & normalizes bps/status safely.

import { MASKED_PAYOUT_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

import type { AffiliateDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-domain/superadmin-affiliates-management.domain';
import type {
  AffiliateWireItem,
  RawPlatformAffiliateRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

/** Masks decrypted bank/UPI payout strings leaving only the last 4 non-whitespace chars visible (Rule 53). */
export function maskAffiliatePayoutDetails(plaintext: string | null): string | null {
  if (!plaintext) {
    return null;
  }
  const compact = plaintext.trim();
  if (compact.length === 0) {
    return null;
  }
  return compact.length <= 4 ? MASKED_PAYOUT_PREFIX : `${MASKED_PAYOUT_PREFIX}${compact.slice(-4)}`;
}

/** Pure mapper matching frontend AffiliateRecordSchema 1:1 without leaking raw payout plaintext. */
export class SuperadminAffiliatesMapper {
  /** Converts raw DB row + pre-masked payout summary into framework-free domain model. */
  static toDomain(
    row: RawPlatformAffiliateRow,
    maskedBankDetails: string | null,
  ): AffiliateDomainModel {
    const joinedAt = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
    const status = row.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';

    return {
      id: row.id,
      referralCode: row.code,
      name: row.name,
      email: row.email,
      phone: row.phone,
      currency: row.currency,
      commissionBps: Number(row.commission_bps),
      totalReferred: Number(row.total_referred),
      referralCount: Number(row.referral_count),
      commissionEarnedMinor: Number(row.commission_earned_minor),
      pendingPayoutMinor: Number(row.pending_payout_minor),
      maskedBankDetails,
      status,
      joinedAt,
    };
  }

  /** Serializes domain model to exact AffiliateRecordSchema wire fields (omitting null optional properties). */
  static toWire(model: AffiliateDomainModel): AffiliateWireItem {
    const conversionRate =
      model.referralCount > 0
        ? Math.round((model.totalReferred / model.referralCount) * 1000) / 10
        : 0;

    return {
      id: model.id,
      name: model.name,
      email: model.email,
      ...(model.phone ? { phone: model.phone } : {}),
      referralCode: model.referralCode,
      totalReferred: model.totalReferred,
      commissionEarned: model.commissionEarnedMinor,
      currency: model.currency,
      commissionRate: model.commissionBps / 100,
      pendingPayout: model.pendingPayoutMinor,
      ...(model.maskedBankDetails ? { bankDetails: model.maskedBankDetails } : {}),
      status: model.status,
      joinedAt: model.joinedAt.toISOString(),
      referralCount: model.referralCount,
      conversionRate,
    };
  }
}
