// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI specs for affiliates-payout-history (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (100% standalone — zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAffiliatesPayoutHistoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-controllers/superadmin-affiliates-payout-history-query.controller';
import { SuperadminAffiliatePayoutHistoryQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-dto/superadmin-affiliates-payout-history-query.dto';
import { SuperadminPayoutHistoryUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-exceptions/superadmin-affiliates-payout-history.exceptions';
import { SuperadminAffiliatesPayoutHistoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-services/superadmin-affiliates-payout-history-query.service';
import { SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-tests/fixtures/superadmin-affiliates-payout-history-mock-scenarios';
import { createAffiliatesPayoutHistoryTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-tests/harness/affiliates-payout-history.harness';

describe('affiliates-payout-history contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAffiliatesPayoutHistoryTestModule();
    expect(mod.get(SuperadminAffiliatesPayoutHistoryQueryController)).toBeDefined();
    expect(mod.get(SuperadminAffiliatesPayoutHistoryQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAffiliatesPayoutHistoryQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAffiliatesPayoutHistoryQueryController.prototype.listPayoutHistory,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAffiliatesPayoutHistoryQueryController(
      {} as SuperadminAffiliatesPayoutHistoryQueryService,
    );
    await expect(controller.listPayoutHistory(undefined, {})).rejects.toBeInstanceOf(
      SuperadminPayoutHistoryUnauthenticatedException,
    );
  });

  it('rejects unknown query params, limit > 100, and raw DB status PAID via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { limit: '500' },
        { type: 'query', metatype: SuperadminAffiliatePayoutHistoryQueryDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { status: 'PAID' },
        { type: 'query', metatype: SuperadminAffiliatePayoutHistoryQueryDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { bogus: '1' },
        { type: 'query', metatype: SuperadminAffiliatePayoutHistoryQueryDto },
      ),
    ).rejects.toThrow();

    const ragValid = (await pipe.transform(
      { format: 'RAG' },
      { type: 'query', metatype: SuperadminAffiliatePayoutHistoryQueryDto },
    )) as SuperadminAffiliatePayoutHistoryQueryDto;
    expect(ragValid.format).toBe('rag');

    await expect(
      pipe.transform(
        { format: 'xml' },
        { type: 'query', metatype: SuperadminAffiliatePayoutHistoryQueryDto },
      ),
    ).rejects.toThrow();
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS.EMPTY.body.meta.total).toBe(0);
    expect(
      Array.isArray(
        SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors,
      ),
    ).toBe(true);
  });

  it('wraps GET /payout-history in canonical ApiSuccess + meta and serves markdown on ?format=rag', async () => {
    const sample = {
      data: SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS.ACTIVE.body.data,
      meta: SUPERADMIN_PAYOUT_HISTORY_MOCK_SCENARIOS.ACTIVE.body.meta,
      message: 'Affiliate payout history loaded',
    };
    const res = {
      status: jest.fn(),
      setHeader: jest.fn(),
      getHeader: () => undefined,
    };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminAffiliatesPayoutHistoryQueryController.prototype.listPayoutHistory,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.meta).toEqual(sample.meta);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminAffiliatesPayoutHistoryQueryController.prototype.listPayoutHistory,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Affiliate Payout History');
  });
});
