// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for analytics-dashboard (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAnalyticsDashboardQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-controllers/superadmin-analytics-dashboard-query.controller';
import { SuperadminAnalyticsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-dto/superadmin-analytics-dashboard-query.dto';
import { SuperadminAnalyticsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-exceptions/superadmin-analytics-dashboard.exceptions';
import { SuperadminAnalyticsDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-query.service';
import { SUPERADMIN_ANALYTICS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-tests/fixtures/superadmin-analytics-dashboard-mock-scenarios';
import { createAnalyticsDashboardTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-tests/harness/analytics-dashboard.harness';

describe('analytics-dashboard contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAnalyticsDashboardTestModule();
    expect(mod.get(SuperadminAnalyticsDashboardQueryController)).toBeDefined();
    expect(mod.get(SuperadminAnalyticsDashboardQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(reflector.get(ROLES_METADATA_KEY, SuperadminAnalyticsDashboardQueryController)).toEqual([
      UserRole.SUPERADMIN,
    ]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAnalyticsDashboardQueryController.prototype.getRevenueMetrics,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAnalyticsDashboardQueryController(
      {} as SuperadminAnalyticsDashboardQueryService,
    );
    await expect(controller.getRevenueMetrics(undefined, {})).rejects.toBeInstanceOf(
      SuperadminAnalyticsUnauthenticatedException,
    );
  });

  it('rejects unsupported presets, bad date format, and unknown query params via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { timeRange: 'all_time' },
        { type: 'query', metatype: SuperadminAnalyticsQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { customStart: '2026/01/01' },
        { type: 'query', metatype: SuperadminAnalyticsQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminAnalyticsQueryDto }),
    ).rejects.toThrow();
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_ANALYTICS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_ANALYTICS_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(SUPERADMIN_ANALYTICS_MOCK_SCENARIOS.EMPTY.body.data.metrics.cac).toBe(0);
    expect(
      Array.isArray(SUPERADMIN_ANALYTICS_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });

  it('wraps GET /superadmin/analytics in canonical ApiSuccess and serves markdown on ?format=rag', async () => {
    const sample = SUPERADMIN_ANALYTICS_MOCK_SCENARIOS.ACTIVE.body.data;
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
      getHandler: () => SuperadminAnalyticsDashboardQueryController.prototype.getRevenueMetrics,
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
      getHandler: () => SuperadminAnalyticsDashboardQueryController.prototype.getRevenueMetrics,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Revenue Analytics');
  });
});
