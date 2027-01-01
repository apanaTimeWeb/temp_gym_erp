// RESPONSIBILITY: Pure framework-free domain model for platform affiliate partners (Rule 89).
// FLOW: Mapper converts RawPlatformAffiliateRow -> AffiliateDomainModel -> wire DTO.

import type { AffiliateWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

/** Pure affiliate domain model isolating partner metrics from ORM/Express. */
export interface AffiliateDomainModel {
  readonly id: string;
  readonly referralCode: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly currency: string;
  readonly commissionBps: number;
  readonly totalReferred: number;
  readonly referralCount: number;
  readonly commissionEarnedMinor: number;
  readonly pendingPayoutMinor: number;
  readonly maskedBankDetails: string | null;
  readonly status: AffiliateWireStatus;
  readonly joinedAt: Date;
}
