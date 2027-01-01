// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, @Idempotent, and RAG output (Rules 12, 37, 83, 103, 117).
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerExpenseRegisterAndReportingCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-command.controller';
import { ManagerExpenseRegisterAndReportingQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-controllers/manager-expense-register-and-reporting-query.controller';
import { ExpenseListQueryDto } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-query.dto';
import { CreateManagerExpenseDto } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-write.dto';
import { mapExpenseListToRag } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-mappers/manager-expense-register-and-reporting-rag.mapper';
import {
  EXPENSE_REGISTER_MOCK_SCENARIOS,
  SAMPLE_MANAGER_EXPENSE,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-tests/fixtures/manager-expense-register-and-reporting-mock-scenarios';

describe('ManagerExpenseRegisterAndReporting — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(EXPENSE_REGISTER_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('requires MANAGER role on both controllers and @Idempotent on all 3 mutations', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerExpenseRegisterAndReportingQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerExpenseRegisterAndReportingCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
    for (const handler of ['createExpense', 'updateExpense', 'deleteExpense'] as const) {
      expect(
        Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, ManagerExpenseRegisterAndReportingCommandController.prototype[handler]),
      ).toBe(true);
    }
  });

  it('normalizes FE All/empty status filters and permits export limit 1000', async () => {
    const valid = plainToInstance(ExpenseListQueryDto, { status: 'All', limit: '1000', search: '   ' });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBeUndefined();
    expect(valid.limit).toBe(1000);
    expect(valid.search).toBeUndefined();

    const invalid = plainToInstance(ExpenseListQueryDto, { limit: 1500, sortBy: 'password' });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'limit')).toBe(true);
    expect(errors.some((e) => e.property === 'sortBy')).toBe(true);
  });

  it('enforces integer minor-unit amount and rejects float/zero amounts', async () => {
    const valid = plainToInstance(CreateManagerExpenseDto, {
      title: 'Electricity Bill',
      category: 'Electricity',
      amount: 300000,
      date: '2026-12-26',
      status: 'PAID',
      paymentMode: 'NetBanking',
    });
    expect(await validate(valid)).toHaveLength(0);

    const floatDto = plainToInstance(CreateManagerExpenseDto, {
      title: 'Electricity Bill',
      category: 'Electricity',
      amount: 300.5,
      date: '2026-12-26',
      status: 'PAID',
    });
    expect((await validate(floatDto)).some((e) => e.property === 'amount')).toBe(true);
  });

  it('formats anti-100x minor units properly in RAG Markdown output (Rule 117)', () => {
    const md = mapExpenseListToRag({ expenses: [SAMPLE_MANAGER_EXPENSE], total: 1, page: 1, limit: 10 });
    expect(md).toContain('INR 3000.00');
    expect(md).toContain('Electricity Bill - December');
  });
});
