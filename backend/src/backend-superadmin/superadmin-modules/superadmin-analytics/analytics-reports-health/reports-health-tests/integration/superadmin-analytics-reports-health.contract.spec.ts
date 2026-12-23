// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for analytics-reports-health (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { SuperadminAnalyticsReportsHealthQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-controllers/superadmin-analytics-reports-health-query.controller';
import { SuperadminHealthReportQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-dto/superadmin-analytics-reports-health-query.dto';
import { SuperadminHealthUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-exceptions/superadmin-analytics-reports-health.exceptions';
import { SuperadminAnalyticsReportsHealthQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-query.service';
import { SUPERADMIN_HEALTH_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-tests/fixtures/superadmin-analytics-reports-health-mock-scenarios';
import { createAnalyticsReportsHealthTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-tests/harness/analytics-reports-health.harness';

describe('analytics-reports-health contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAnalyticsReportsHealthTestModule();
    expect(mod.get(SuperadminAnalyticsReportsHealthQueryController)).toBeDefined();
    expect(mod.get(SuperadminAnalyticsReportsHealthQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAnalyticsReportsHealthQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAnalyticsReportsHealthQueryController.prototype.listHealthReports,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAnalyticsReportsHealthQueryController(
      {} as SuperadminAnalyticsReportsHealthQueryService,
    );
    await expect(controller.listHealthReports(undefined, {})).rejects.toBeInstanceOf(
      SuperadminHealthUnauthenticatedException,
    );
  });

  it('rejects unsupported preset, bad date format, and unknown query params via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { preset: 'BOGUS' },
        { type: 'query', metatype: SuperadminHealthReportQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { startDate: '23-12-2026' },
        { type: 'query', metatype: SuperadminHealthReportQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminHealthReportQueryDto }),
    ).rejects.toThrow();
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_HEALTH_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_HEALTH_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(
      Array.isArray(SUPERADMIN_HEALTH_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });
});
