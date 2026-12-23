// RESPONSIBILITY: Contract, RBAC, DTO, and isolated DI tests for audit-compliance-dashboard (Gate 8).
// FLOW: Jest -> TestingModule + ValidationPipe + Reflector (zero sibling imports).

import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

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

  it('rejects unknown query params via strict ValidationPipe', async () => {
    await expect(
      pipe.transform({ extra: 'x' }, { type: 'query', metatype: SuperadminComplianceQueryDto }),
    ).rejects.toThrow();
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
