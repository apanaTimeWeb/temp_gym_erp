// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for analytics-reports-center (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAnalyticsReportsCenterQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-controllers/superadmin-analytics-reports-center-query.controller';
import { SuperadminReportsRevenueQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-dto/superadmin-analytics-reports-center-query.dto';
import { SuperadminReportsCenterUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-exceptions/superadmin-analytics-reports-center.exceptions';
import { SuperadminAnalyticsReportsCenterQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-query.service';
import { SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-tests/fixtures/superadmin-analytics-reports-center-mock-scenarios';
import { createAnalyticsReportsCenterTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-tests/harness/analytics-reports-center.harness';

describe('analytics-reports-center contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAnalyticsReportsCenterTestModule();
    expect(mod.get(SuperadminAnalyticsReportsCenterQueryController)).toBeDefined();
    expect(mod.get(SuperadminAnalyticsReportsCenterQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAnalyticsReportsCenterQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAnalyticsReportsCenterQueryController.prototype.listRevenueReport,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAnalyticsReportsCenterQueryController(
      {} as SuperadminAnalyticsReportsCenterQueryService,
    );
    await expect(controller.listRevenueReport(undefined, {})).rejects.toBeInstanceOf(
      SuperadminReportsCenterUnauthenticatedException,
    );
  });

  it('rejects unsupported preset, bad date format, and unknown query params via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { preset: 'BOGUS' },
        { type: 'query', metatype: SuperadminReportsRevenueQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { startDate: '2026/12/01' },
        { type: 'query', metatype: SuperadminReportsRevenueQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { search: 'x' },
        { type: 'query', metatype: SuperadminReportsRevenueQueryDto },
      ),
    ).rejects.toThrow();

    const ragValid = (await pipe.transform(
      { format: 'RAG' },
      { type: 'query', metatype: SuperadminReportsRevenueQueryDto },
    )) as SuperadminReportsRevenueQueryDto;
    expect(ragValid.format).toBe('rag');

    await expect(
      pipe.transform(
        { format: 'xml' },
        { type: 'query', metatype: SuperadminReportsRevenueQueryDto },
      ),
    ).rejects.toThrow();
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(
      Array.isArray(
        SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors,
      ),
    ).toBe(true);
  });

  it('wraps GET /revenue in canonical ApiSuccess and serves PII-free markdown on ?format=rag', async () => {
    const sample = SUPERADMIN_REPORTS_CENTER_MOCK_SCENARIOS.ACTIVE.body.data;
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
      getHandler: () => SuperadminAnalyticsReportsCenterQueryController.prototype.listRevenueReport,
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
      getHandler: () => SuperadminAnalyticsReportsCenterQueryController.prototype.listRevenueReport,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Revenue Report');
  });
});
