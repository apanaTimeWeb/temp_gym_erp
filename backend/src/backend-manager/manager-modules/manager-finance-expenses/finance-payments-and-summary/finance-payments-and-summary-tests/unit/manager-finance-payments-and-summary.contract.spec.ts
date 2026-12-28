// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, @Idempotent, and RAG PII masking (Rules 12, 35, 37, 83, 103, 117).
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector metadata + RAG checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerFinancePaymentsAndSummaryCommandController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-command.controller';
import { ManagerFinancePaymentsAndSummaryQueryController } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-controllers/manager-finance-payments-and-summary-query.controller';
import { FinancePaymentsQueryDto } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-dto/manager-finance-payments-and-summary-query.dto';
import { mapFinancePaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-mappers/manager-finance-payments-and-summary-rag.mapper';
import {
  FINANCE_PAYMENTS_MOCK_SCENARIOS,
  SAMPLE_FINANCE_PAYMENT,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-tests/fixtures/manager-finance-payments-and-summary-mock-scenarios';

describe('ManagerFinancePaymentsAndSummary — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(FINANCE_PAYMENTS_MOCK_SCENARIOS).sort()).toEqual([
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

  it('requires MANAGER role on both controllers and @Idempotent on legacy POST payments', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerFinancePaymentsAndSummaryQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerFinancePaymentsAndSummaryCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(
      Reflect.getMetadata(
        IDEMPOTENT_METADATA_KEY,
        ManagerFinancePaymentsAndSummaryCommandController.prototype.createPayment,
      ),
    ).toBe(true);
  });

  it('normalizes ALL/empty filters and rejects limit > 1000', async () => {
    const valid = plainToInstance(FinancePaymentsQueryDto, {
      status: 'ALL',
      method: 'all',
      limit: '1000',
      search: '   ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBeUndefined();
    expect(valid.method).toBeUndefined();
    expect(valid.limit).toBe(1000);

    const invalid = plainToInstance(FinancePaymentsQueryDto, { limit: 2000, status: 'INVALID' });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'limit')).toBe(true);
    expect(errors.some((e) => e.property === 'status')).toBe(true);
  });

  it('masks member email PII and formats anti-100x minor units in RAG output (Rules 35, 117)', () => {
    const md = mapFinancePaymentsListToRag({ payments: [SAMPLE_FINANCE_PAYMENT], total: 1 });
    expect(md).toContain('INR 3000.00');
    expect(md).toContain('a***@gym.com');
    expect(md).not.toContain('aarav.sharma@gym.com');
    expect(md).not.toContain('+919876543210');
  });
});
