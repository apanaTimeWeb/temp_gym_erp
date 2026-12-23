// RESPONSIBILITY: Owns immutable double-entry TENANT_DB.ledger_entries entity (Rules 39A, 58, 72, 95, 119).
// FLOW: admin-finance/finance-staff-ledger-management -> LedgerEntryEntity (zero deleted_at; reversals append compensating entries).

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Double-entry posting direction. */
export enum LedgerEntryDirection {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

/** Strictly append-only double-entry financial ledger row (Rule 119). */
@Entity({ name: 'ledger_entries' })
export class LedgerEntryEntity extends BaseImmutableEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId!: string | null;

  @Column({ name: 'journal_id', type: 'uuid' })
  journalId!: string;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId!: string;

  @Column({
    name: 'direction',
    type: 'enum',
    enum: LedgerEntryDirection,
    enumName: 'ledger_entry_direction_enum',
  })
  direction!: LedgerEntryDirection;

  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'entry_type', type: 'varchar', length: 64 })
  entryType!: string;

  @Column({ name: 'reference_type', type: 'varchar', length: 64 })
  referenceType!: string;

  @Column({ name: 'reference_id', type: 'uuid' })
  referenceId!: string;

  @Column({ name: 'staff_id', type: 'uuid', nullable: true })
  staffId!: string | null;

  @Column({ name: 'member_id', type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ name: 'payment_method', type: 'varchar', length: 32, nullable: true })
  paymentMethod!: string | null;

  @Column({ name: 'narration', type: 'varchar', length: 300, nullable: true })
  narration!: string | null;
}
