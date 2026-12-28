// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for audit-compliance-dashboard (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAuditComplianceDashboardQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-controllers/superadmin-audit-compliance-dashboard-query.controller';
import { SuperadminComplianceQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-dto/superadmin-audit-compliance-dashboard-query.dto';
import { SuperadminComplianceUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-exceptions/superadmin-audit-compliance-dashboard.exceptions';
import { SuperadminAuditComplianceDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-services/superadmin-audit-compliance-dashboard-query.service';
import { SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-tests/fixtures/superadmin-audit-compliance-dashboard-mock-scenarios';
import { createAuditComplianceDashboardTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-tests/harness/audit-compliance-dashboard.harness';

describe('audit-compliance-dashboard contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createAuditComplianceDashboardTestModule();
    expect(mod.get(SuperadminAuditComplianceDashboardQueryController)).toBeDefined();
    expect(mod.get(SuperadminAuditComplianceDashboardQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAuditComplianceDashboardQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAuditComplianceDashboardQueryController.prototype.getComplianceOverview,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAuditComplianceDashboardQueryController(
      {} as SuperadminAuditComplianceDashboardQueryService,
    );
    await expect(controller.getComplianceOverview(undefined, {})).rejects.toBeInstanceOf(
      SuperadminComplianceUnauthenticatedException,
    );
  });

  it('accepts ?format=json|rag and rejects unknown query params or invalid format via strict ValidationPipe', async () => {
    await expect(
      pipe.transform({ format: 'rag' }, { type: 'query', metatype: SuperadminComplianceQueryDto }),
    ).resolves.toEqual({ format: 'rag' });
    await expect(
      pipe.transform({ format: 'json' }, { type: 'query', metatype: SuperadminComplianceQueryDto }),
    ).resolves.toEqual({ format: 'json' });
    await expect(
      pipe.transform({ format: 'xml' }, { type: 'query', metatype: SuperadminComplianceQueryDto }),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminComplianceQueryDto }),
    ).rejects.toThrow();
  });

  it('wraps GET /compliance in canonical ApiSuccess and serves PII-free markdown on ?format=rag', async () => {
    const sample = SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS.ACTIVE.body.data;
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
        SuperadminAuditComplianceDashboardQueryController.prototype.getComplianceOverview,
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
        SuperadminAuditComplianceDashboardQueryController.prototype.getComplianceOverview,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Audit & Compliance Dashboard');
    expect(ragOutput).not.toContain('gst_number');
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(
      Array.isArray(SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });
});
