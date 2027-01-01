// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.ledger_accounts Chart of Accounts (Rules 0G, 39A, 58, 119).
// FLOW: admin-finance/finance-staff-ledger-management -> LedgerAccountEntity (Decision #2 shared source of truth).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Standard double-entry Chart of Accounts classification. */
export enum LedgerAccountType {
  ASSET = 'ASSET',
  LIABILITY = 'LIABILITY',
  REVENUE = 'REVENUE',
  EXPENSE = 'EXPENSE',
}

/** Authoritative Chart of Accounts entity for admin, manager, and trainer postings. */
@Entity({ name: 'ledger_accounts' })
export class LedgerAccountEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 48 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({
    name: 'account_type',
    type: 'enum',
    enum: LedgerAccountType,
    enumName: 'ledger_account_type_enum',
  })
  accountType!: LedgerAccountType;

  @Column({ name: 'is_system', type: 'boolean', default: true })
  isSystem!: boolean;
}
