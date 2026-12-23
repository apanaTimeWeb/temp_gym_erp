// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_affiliate_payouts (Rules 39A, 58, 72, 95, 122).
// FLOW: affiliates-payout-history -> PlatformAffiliatePayoutEntity -> MASTER_DB.platform_affiliate_payouts.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for platform affiliate commission payouts (DB enum). */
export enum PlatformAffiliatePayoutStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

/** Supported payout rail methods matching frontend AffiliatePayoutMethodSchema 1:1. */
export enum PlatformAffiliatePayoutMethod {
  BANK_TRANSFER = 'BANK_TRANSFER',
  PAYPAL = 'PAYPAL',
}

/** Affiliate payout disbursement ledger storing positive BIGINT minor units and ISO-4217 currency. */
@Entity({ name: 'platform_affiliate_payouts' })
export class PlatformAffiliatePayoutEntity extends BaseMasterEntity {
  @Column({ name: 'affiliate_id', type: 'uuid' })
  affiliateId!: string;

  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'method',
    type: 'enum',
    enum: PlatformAffiliatePayoutMethod,
    enumName: 'plat_aff_pay_method_enum',
    default: PlatformAffiliatePayoutMethod.BANK_TRANSFER,
  })
  method!: PlatformAffiliatePayoutMethod;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformAffiliatePayoutStatus,
    enumName: 'plat_aff_pay_status_enum',
    default: PlatformAffiliatePayoutStatus.PENDING,
  })
  status!: PlatformAffiliatePayoutStatus;

  @Column({ name: 'reference_code', type: 'varchar', length: 80, nullable: true })
  referenceCode!: string | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;
}
