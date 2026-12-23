// RESPONSIBILITY: Pure framework-free domain model for affiliate payout ledger entries (Rule 89).
// FLOW: Mapper converts RawAffiliatePayoutRow -> AffiliatePayoutDomainModel -> wire DTO.

import type {
  PayoutWireMethod,
  PayoutWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';

/** Pure payout ledger domain model isolating financial audit records from ORM/Express. */
export interface AffiliatePayoutDomainModel {
  readonly id: string;
  readonly affiliateId: string;
  readonly affiliateName: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly method: PayoutWireMethod;
  readonly referenceId: string;
  readonly status: PayoutWireStatus;
  readonly paidAt: Date;
}
