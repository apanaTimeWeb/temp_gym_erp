// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for audit-compliance-global-audit-overview (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ExecutionContext, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAuditComplianceGlobalAuditOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-controllers/superadmin-audit-compliance-global-audit-overview-query.controller';
import { SuperadminGlobalAuditQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-dto/superadmin-audit-compliance-global-audit-overview-query.dto';
import { SuperadminGlobalAuditUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-exceptions/superadmin-audit-compliance-global-audit-overview.exceptions';
import { SuperadminAuditComplianceGlobalAuditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-services/superadmin-audit-compliance-global-audit-overview-query.service';
import { SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-tests/fixtures/superadmin-audit-compliance-global-audit-overview-mock-scenarios';
import { createGlobalAuditTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-tests/harness/audit-compliance-global-audit-overview.harness';

describe('audit-compliance-global-audit-overview contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core DB provider only', async () => {
    const mod = await createGlobalAuditTestModule();
    expect(mod.get(SuperadminAuditComplianceGlobalAuditOverviewQueryController)).toBeDefined();
    expect(mod.get(SuperadminAuditComplianceGlobalAuditOverviewQueryService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role, omits @Idempotent() on GET, and rejects unauthenticated actor', async () => {
    const reflector = new Reflector();
    expect(
      reflector.get(
        ROLES_METADATA_KEY,
        SuperadminAuditComplianceGlobalAuditOverviewQueryController,
      ),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAuditComplianceGlobalAuditOverviewQueryController.prototype.listGlobalAuditLogs,
      ),
    ).toBeUndefined();

    const controller = new SuperadminAuditComplianceGlobalAuditOverviewQueryController(
      {} as SuperadminAuditComplianceGlobalAuditOverviewQueryService,
    );
    await expect(controller.listGlobalAuditLogs(undefined, {})).rejects.toBeInstanceOf(
      SuperadminGlobalAuditUnauthenticatedException,
    );
  });

  it('accepts ?format=json|rag and rejects oversized limit, invalid filters, or unknown query params', async () => {
    await expect(
      pipe.transform({ format: 'rag' }, { type: 'query', metatype: SuperadminGlobalAuditQueryDto }),
    ).resolves.toMatchObject({ format: 'rag' });
    await expect(
      pipe.transform({ format: 'json' }, { type: 'query', metatype: SuperadminGlobalAuditQueryDto }),
    ).resolves.toMatchObject({ format: 'json' });
    await expect(
      pipe.transform({ format: 'xml' }, { type: 'query', metatype: SuperadminGlobalAuditQueryDto }),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ limit: '500' }, { type: 'query', metatype: SuperadminGlobalAuditQueryDto }),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { severity: 'HIGH' },
        { type: 'query', metatype: SuperadminGlobalAuditQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform(
        { actorType: 'BOT' },
        { type: 'query', metatype: SuperadminGlobalAuditQueryDto },
      ),
    ).rejects.toThrow();
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminGlobalAuditQueryDto }),
    ).rejects.toThrow();
  });

  it('wraps GET /audit-logs in canonical ApiSuccess with meta and serves PII/IP-free markdown on ?format=rag', async () => {
    const sample = {
      data: SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.ACTIVE.body.data,
      meta: SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.ACTIVE.body.meta,
      message: SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.ACTIVE.body.message,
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
      getHandler: () =>
        SuperadminAuditComplianceGlobalAuditOverviewQueryController.prototype.listGlobalAuditLogs,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.meta).toEqual(sample.meta);
    expect(envelope.data).toEqual(sample.data);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () =>
        SuperadminAuditComplianceGlobalAuditOverviewQueryController.prototype.listGlobalAuditLogs,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Global Audit Logs');
    expect(ragOutput).not.toContain('ipAddress');
    expect(ragOutput).not.toContain(sample.data[0]?.ipAddress ?? '___none___');
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    expect(Object.keys(SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.EMPTY.body.meta.totalPages).toBe(1);
    expect(
      Array.isArray(SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS.VALIDATION_ERROR.body.validationErrors),
    ).toBe(true);
  });
});
