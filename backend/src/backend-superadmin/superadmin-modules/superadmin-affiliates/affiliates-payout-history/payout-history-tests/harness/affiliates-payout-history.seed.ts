// RESPONSIBILITY: Deterministic seed descriptor for affiliates-payout-history disposable DB tests (Rule 113).
// FLOW: Local PG verification -> SUPERADMIN_PAYOUT_HISTORY_SEED_ROWS -> never imported in production.

import type {
  PlatformAffiliatePayoutMethod,
  PlatformAffiliatePayoutStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-repositories/platform-affiliate-payout.entity';

/** Seed payout ledger row shape for isolated test databases. */
export interface PayoutSeedRow {
  readonly amountMinor: string;
  readonly currency: string;
  readonly method: PlatformAffiliatePayoutMethod;
  readonly status: PlatformAffiliatePayoutStatus;
  readonly referenceCode: string | null;
}

/** Deterministic non-PII payout history test rows covering BIGINT and both methods. */
export const SUPERADMIN_PAYOUT_HISTORY_SEED_ROWS: readonly PayoutSeedRow[] = [
  {
    amountMinor: '500000',
    currency: 'INR',
    method: 'BANK_TRANSFER' as PlatformAffiliatePayoutMethod,
    status: 'PAID' as PlatformAffiliatePayoutStatus,
    referenceCode: 'PAY-SEED-001',
  },
  {
    amountMinor: '3500000000',
    currency: 'INR',
    method: 'PAYPAL' as PlatformAffiliatePayoutMethod,
    status: 'PENDING' as PlatformAffiliatePayoutStatus,
    referenceCode: 'PAY-SEED-BIGINT',
  },
];
