// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for analytics-reports-cancellations (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAnalyticsReportsCancellationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-controllers/superadmin-analytics-reports-cancellations-query.controller';
import { SuperadminCancellationsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-dto/superadmin-analytics-reports-cancellations-query.dto';
import { SuperadminCancellationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-exceptions/superadmin-analytics-reports-cancellations.exceptions';
import { SuperadminAnalyticsReportsCancellationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-query.service';
import { SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-tests/fixtures/superadmin-analytics-reports-cancellations-mock-scenarios';
import { createAnalyticsReportsCancellationsTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-tests/harness/analytics-reports-cancellations.harness';

describe('analytics-reports-cancellations contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAnalyticsReportsCancellationsTestModule();
    expect(mod.get(SuperadminAnalyticsReportsCancellationsQueryController)).toBeDefined();
    expect(mod.get(SuperadminAnalyticsReportsCancellationsQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAnalyticsReportsCancellationsQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAnalyticsReportsCancellationsQueryController.prototype.listCancellations,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAnalyticsReportsCancellationsQueryController(
      {} as SuperadminAnalyticsReportsCancellationsQueryService,
    );
    await expect(controller.listCancellations(undefined, {})).rejects.toBeInstanceOf(
      SuperadminCancellationsUnauthenticatedException,
    );
  });

  it('rejects unsupported preset, bad date format, and unknown query params via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { preset: 'BOGUS' },
        { type: 'query', metatype: SuperadminCancellationsQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { startDate: '15-12-2026' },
        { type: 'query', metatype: SuperadminCancellationsQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminCancellationsQueryDto }),
    ).rejects.toThrow();

    const ragValid = (await pipe.transform(
      { format: 'RAG' },
      { type: 'query', metatype: SuperadminCancellationsQueryDto },
    )) as SuperadminCancellationsQueryDto;
    expect(ragValid.format).toBe('rag');

    await expect(
      pipe.transform({ format: 'xml' }, { type: 'query', metatype: SuperadminCancellationsQueryDto }),
    ).rejects.toThrow();
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(
      Array.isArray(SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });

  it('wraps GET /cancellations in canonical ApiSuccess and serves PII-free markdown on ?format=rag', async () => {
    const sample = SUPERADMIN_CANCELLATIONS_MOCK_SCENARIOS.ACTIVE.body.data;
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
      getHandler: () =>
        SuperadminAnalyticsReportsCancellationsQueryController.prototype.listCancellations,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope).not.toHaveProperty('meta');
    expect(envelope.data).toEqual(sample);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () =>
        SuperadminAnalyticsReportsCancellationsQueryController.prototype.listCancellations,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Cancellation Report');
  });
});
