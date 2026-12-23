// RESPONSIBILITY: Creates TENANT_DB.ledger_accounts and immutable ledger_entries (Rules 24, 60, 100, 119).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (Decision #2).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceLedgerCreateLedgerTables1766478900000 implements MigrationInterface {
  name = 'AdminFinanceLedgerCreateLedgerTables1766478900000';

  /** Creates Chart of Accounts and immutable double-entry ledger tables. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "ledger_account_type_enum" AS ENUM ('ASSET', 'LIABILITY', 'REVENUE', 'EXPENSE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "ledger_entry_direction_enum" AS ENUM ('DEBIT', 'CREDIT')`,
    );

    await queryRunner.query(`
      CREATE TABLE "ledger_accounts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "code" varchar(48) NOT NULL,
        "name" varchar(120) NOT NULL,
        "account_type" "ledger_account_type_enum" NOT NULL,
        "is_system" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_ledger_accounts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ledger_accounts_code_active" ON "ledger_accounts" ("gym_id", "code") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "ledger_entries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "journal_id" uuid NOT NULL,
        "account_id" uuid NOT NULL,
        "direction" "ledger_entry_direction_enum" NOT NULL,
        "amount_minor" bigint NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "entry_type" varchar(64) NOT NULL,
        "reference_type" varchar(64) NOT NULL,
        "reference_id" uuid NOT NULL,
        "staff_id" uuid NULL,
        "member_id" uuid NULL,
        "payment_method" varchar(32) NULL,
        "narration" varchar(300) NULL,
        CONSTRAINT "PK_ledger_entries" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_ledger_ent_amt_pos" CHECK ("amount_minor" > 0),
        CONSTRAINT "FK_ledger_ent_ledger_acc_acc_id" FOREIGN KEY ("account_id") REFERENCES "ledger_accounts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_ledger_ent_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_ledger_ent_staff_st_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_ledger_ent_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_ledger_ent_journal_id" ON "ledger_entries" ("journal_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ledger_ent_ref_lookup" ON "ledger_entries" ("reference_type", "reference_id")`,
    );
  }

  /** Drops ledger_entries, ledger_accounts, and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ledger_entries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ledger_accounts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "ledger_entry_direction_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "ledger_account_type_enum"`);
  }
}
