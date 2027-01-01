// RESPONSIBILITY: Forward additive migration enforcing amount_minor > 0 on TENANT_DB.expenses (BUG-0295).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive CHECK constraint (reversible).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceExpensesAddAmountGtZeroCheck1766483580000 implements MigrationInterface {
  name = 'AdminFinanceExpensesAddAmountGtZeroCheck1766483580000';

  /** Adds CHECK constraint ensuring expense amount_minor is strictly greater than zero. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'CHK_expenses_amount_gt_zero'
            AND conrelid = 'expenses'::regclass
        ) THEN
          ALTER TABLE "expenses"
            ADD CONSTRAINT "CHK_expenses_amount_gt_zero"
            CHECK ("amount_minor" > 0);
        END IF;
      END $$;
    `);
  }

  /** Drops CHK_expenses_amount_gt_zero cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT IF EXISTS "CHK_expenses_amount_gt_zero"`,
    );
  }
}
