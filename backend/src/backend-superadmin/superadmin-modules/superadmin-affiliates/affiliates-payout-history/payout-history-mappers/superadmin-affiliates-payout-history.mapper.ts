// RESPONSIBILITY: Pure mapper converting RawAffiliatePayoutRow <-> DomainModel <-> AffiliatePayoutWireItem (Rules 35, 89, 122).
// FLOW: ReadRepository -> SuperadminAffiliatesPayoutHistoryMapper -> exact AffiliatePayoutRecordSchema fields.

import type { AffiliatePayoutDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-domain/superadmin-affiliates-payout-history.domain';
import type {
  AffiliatePayoutWireItem,
  RawAffiliatePayoutRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';

/** Pure mapper aligning DB enum statuses (`PAID`) and nullable columns with the FE wire contract 1:1. */
export class SuperadminAffiliatesPayoutHistoryMapper {
  /** Converts raw joined DB row into framework-free domain model. */
  static toDomain(row: RawAffiliatePayoutRow): AffiliatePayoutDomainModel {
    const rawDate = row.paid_at ?? row.created_at;
    const paidAt = rawDate instanceof Date ? rawDate : new Date(rawDate);
    const status = row.status === 'PAID' ? 'COMPLETED' : 'PENDING';
    const method = row.method === 'PAYPAL' ? 'PAYPAL' : 'BANK_TRANSFER';

    return {
      id: row.id,
      affiliateId: row.affiliate_id,
      affiliateName: row.affiliate_name?.trim() || 'Deleted Partner',
      amountMinor: Number(row.amount_minor),
      currency: row.currency,
      method,
      referenceId: row.reference_code ?? '',
      status,
      paidAt,
    };
  }

  /** Serializes domain model to exact AffiliatePayoutRecordSchema wire fields. */
  static toWire(model: AffiliatePayoutDomainModel): AffiliatePayoutWireItem {
    return {
      id: model.id,
      affiliateId: model.affiliateId,
      affiliateName: model.affiliateName,
      amount: model.amountMinor,
      currency: model.currency,
      method: model.method,
      referenceId: model.referenceId,
      status: model.status,
      paidAt: model.paidAt.toISOString(),
    };
  }
}
