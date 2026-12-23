// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for audit-compliance-global-audit-overview (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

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

  it('rejects oversized limit, invalid severity/actorType, and unknown query params', async () => {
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
