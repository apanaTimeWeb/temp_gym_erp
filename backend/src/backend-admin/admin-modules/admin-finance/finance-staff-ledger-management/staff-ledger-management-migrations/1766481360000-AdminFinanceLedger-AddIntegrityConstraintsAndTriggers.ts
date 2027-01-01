// RESPONSIBILITY: Additive forward migration adding ISO-4217 currency CHECK, lookup indexes, immutability trigger, and deferred balanced double-entry trigger (Rules 24, 39A, 60, 100, 109, 119).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478900000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceLedgerAddIntegrityConstraintsAndTriggers1766481360000
  implements MigrationInterface
{
  name = 'AdminFinanceLedgerAddIntegrityConstraintsAndTriggers1766481360000';

  /** Adds CHECKs, scoped lookup indexes, immutability trigger, and deferred double-entry balance trigger. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "ledger_accounts"
        ADD CONSTRAINT "CHK_ledger_acc_code_nn" CHECK (char_length(btrim("code")) >= 1)
    `);
    await queryRunner.query(`
      ALTER TABLE "ledger_entries"
        ADD CONSTRAINT "CHK_ledger_ent_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$')
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ledger_ent_gym_staff_dt" ON "ledger_entries" ("gym_id", "staff_id", "created_at" ASC, "id" ASC) WHERE "staff_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ledger_ent_gym_type_cur" ON "ledger_entries" ("gym_id", "entry_type", "currency")`,
    );

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION "fn_ledger_entries_immutable"() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'ledger_entries is immutable (Rule 119): % forbidden', TG_OP USING ERRCODE = '55000';
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TRG_ledger_entries_no_mut"
        BEFORE UPDATE OR DELETE ON "ledger_entries"
        FOR EACH ROW EXECUTE FUNCTION "fn_ledger_entries_immutable"()
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION "fn_ledger_journal_balanced"() RETURNS trigger AS $$
      DECLARE
        v_net numeric;
      BEGIN
        SELECT COALESCE(SUM(CASE WHEN "direction" = 'DEBIT' THEN "amount_minor"::numeric ELSE -"amount_minor"::numeric END), 0)
          INTO v_net
        FROM "ledger_entries"
        WHERE "gym_id" = NEW."gym_id" AND "journal_id" = NEW."journal_id" AND "currency" = NEW."currency";
        IF v_net <> 0 THEN
          RAISE EXCEPTION 'Unbalanced ledger journal % (%): net=%', NEW."journal_id", NEW."currency", v_net USING ERRCODE = '23514';
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE CONSTRAINT TRIGGER "TRG_ledger_journal_bal"
        AFTER INSERT ON "ledger_entries"
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION "fn_ledger_journal_balanced"()
    `);
  }

  /** Reverts triggers, functions, indexes, and CHECK constraints cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER IF EXISTS "TRG_ledger_journal_bal" ON "ledger_entries"`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS "fn_ledger_journal_balanced"()`);
    await queryRunner.query(`DROP TRIGGER IF EXISTS "TRG_ledger_entries_no_mut" ON "ledger_entries"`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS "fn_ledger_entries_immutable"()`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ledger_ent_gym_type_cur"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ledger_ent_gym_staff_dt"`);
    await queryRunner.query(`ALTER TABLE "ledger_entries" DROP CONSTRAINT IF EXISTS "CHK_ledger_ent_currency_iso"`);
    await queryRunner.query(`ALTER TABLE "ledger_accounts" DROP CONSTRAINT IF EXISTS "CHK_ledger_acc_code_nn"`);
  }
}
