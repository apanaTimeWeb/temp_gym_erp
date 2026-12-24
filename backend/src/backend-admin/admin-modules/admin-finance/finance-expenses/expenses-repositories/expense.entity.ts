// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.expenses (Rules 0G, 39A, 58, 71, 72, 95, 109, 118).
// FLOW: admin-finance/finance-expenses -> ExpenseEntity (P&L includes APPROVED strictly — Rule 118).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical expense approval enum (Rule 118 P&L uses APPROVED strictly). */
export enum ExpenseStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Canonical individual payment modes for recorded expenses (Rule 118). */
export enum ExpensePaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  ONLINE_GATEWAY = 'ONLINE_GATEWAY',
}

/** Tenant operational expense record (integer minor units + ISO-4217 currency). */
@Entity({ name: 'expenses' })
export class ExpenseEntity extends BaseBranchEntity {
  @Column({ name: 'category', type: 'varchar', length: 64 })
  category!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'tax_amount_minor', type: 'integer', default: 0 })
  taxAmountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'expense_date', type: 'date' })
  expenseDate!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ExpenseStatus,
    enumName: 'expenses_status_enum',
    default: ExpenseStatus.DRAFT,
  })
  status!: ExpenseStatus;

  @Column({ name: 'approved_by_user_id', type: 'uuid', nullable: true })
  approvedByUserId!: string | null;

  @Column({ name: 'recorded_by_user_id', type: 'uuid', nullable: true })
  recordedByUserId!: string | null;

  @Column({ name: 'recorded_by_name', type: 'varchar', length: 120, nullable: true })
  recordedByName!: string | null;

  @Column({ name: 'payment_mode', type: 'varchar', length: 32, nullable: true })
  paymentMode!: ExpensePaymentMode | null;

  @Column({ name: 'vendor', type: 'varchar', length: 160, nullable: true })
  vendor!: string | null;

  @Column({ name: 'bill_number', type: 'varchar', length: 80, nullable: true })
  billNumber!: string | null;

  @Column({ name: 'receipt_url', type: 'varchar', length: 500, nullable: true })
  receiptUrl!: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true })
  notes!: string | null;
}
