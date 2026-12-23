// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.expenses (Rules 0G, 39A, 58, 71, 72, 95, 118).
// FLOW: admin-finance/finance-expenses -> ExpenseEntity (P&L includes APPROVED only — Rule 118).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical expense approval enum (Rule 118 P&L uses APPROVED strictly). */
export enum ExpenseStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Tenant operational expense record (minor units only). */
@Entity({ name: 'expenses' })
export class ExpenseEntity extends BaseBranchEntity {
  @Column({ name: 'category', type: 'varchar', length: 64 })
  category!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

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
}
