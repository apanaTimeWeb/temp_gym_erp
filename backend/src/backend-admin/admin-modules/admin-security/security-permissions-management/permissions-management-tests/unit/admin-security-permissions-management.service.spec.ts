// RESPONSIBILITY: Behavioral unit tests covering self-mod ban, escalation defense, tenant isolation, caching, and reset.
// FLOW: Jest -> isolated TestingModule -> asserts all security invariants and fail-closed error paths.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';

import {
  AdminPermissionsInvalidStaffIdException,
  AdminPermissionsProtectedRoleException,
  AdminPermissionsQueryFailedException,
  AdminPermissionsSelfModificationForbiddenException,
  AdminPermissionsStaffNotFoundException,
  AdminPermissionsUnsupportedKeyException,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import {
  mapRolePermissionsToRag,
  mapStaffOverridesToRag,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-mappers/admin-security-permissions-management-rag.mapper';
import { AdminSecurityPermissionsManagementCatalogRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-catalog.repository';
import { AdminSecurityPermissionsManagementReadRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-read.repository';
import { AdminSecurityPermissionsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-write.repository';
import { AdminSecurityPermissionsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-orchestrator.service';
import { AdminSecurityPermissionsManagementQueryService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-query.service';
import {
  createPermissionsManagementTestModule,
  PERMS_HARNESS_IDS,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-tests/harness/security-permissions-management.harness';

describe('SecurityPermissionsManagement behavioral security & persistence', () => {
  it('merges MASTER_DB defaults with TENANT_DB role overrides and never swallows DB failures', async () => {
    const { moduleRef, stubs } = await createPermissionsManagementTestModule();
    const queryService = moduleRef.get(AdminSecurityPermissionsManagementQueryService);
    const catalogRepo = moduleRef.get(AdminSecurityPermissionsManagementCatalogRepository);
    const readRepo = moduleRef.get(AdminSecurityPermissionsManagementReadRepository);

    jest.spyOn(catalogRepo, 'findRolePermissionDefaults').mockResolvedValue([
      { role_code: 'MANAGER', permission_key: 'reports.export', is_granted: true },
      { role_code: 'TRAINER', permission_key: 'reports.export', is_granted: false },
    ]);
    jest.spyOn(readRepo, 'findRoleOverridesByGym').mockResolvedValue([
      { role_code: 'manager', permission_key: 'reports.export', is_allowed: false },
    ]);

    const matrix = await queryService.fetchPermissions();
    expect(matrix).toEqual([
      { role: 'MANAGER', permissions: { 'reports.export': false } },
      { role: 'TRAINER', permissions: { 'reports.export': false } },
    ]);
    expect(mapRolePermissionsToRag(matrix)).toContain('MANAGER');
    expect(stubs.redisCache.set).toHaveBeenCalledTimes(1);

    jest.spyOn(readRepo, 'findRoleOverridesByGym').mockRejectedValueOnce(new Error('DB down'));
    await expect(queryService.fetchPermissions()).rejects.toThrow(AdminPermissionsQueryFailedException);
    await moduleRef.close();
  });

  it('blocks self-modification, protected ADMIN/SUPERADMIN targets, invalid UUID, unsupported keys, and missing staff', async () => {
    const { moduleRef, stubs } = await createPermissionsManagementTestModule();
    const orchestrator = moduleRef.get(AdminSecurityPermissionsManagementOrchestratorService);
    const writeRepo = moduleRef.get(AdminSecurityPermissionsManagementWriteRepository);

    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false,
      ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) =>
      work({ manager: {}, onAfterCommit: jest.fn() }),
    );

    await expect(
      orchestrator.updateStaffPermission('not-a-uuid', { permission: 'reports.export', enabled: false }, PERMS_HARNESS_IDS.IDEM_KEY),
    ).rejects.toThrow(AdminPermissionsInvalidStaffIdException);

    await expect(
      orchestrator.updateStaffPermission(
        PERMS_HARNESS_IDS.STAFF_MANAGER,
        { permission: 'superadmin.root' as 'reports.export', enabled: true },
        PERMS_HARNESS_IDS.IDEM_KEY,
      ),
    ).rejects.toThrow(AdminPermissionsUnsupportedKeyException);

    const lockStaffSpy = jest.spyOn(writeRepo, 'lockStaffForShare');
    lockStaffSpy.mockResolvedValueOnce(null);
    await expect(
      orchestrator.updateStaffPermission(PERMS_HARNESS_IDS.STAFF_MANAGER, { permission: 'reports.export', enabled: false }, PERMS_HARNESS_IDS.IDEM_KEY),
    ).rejects.toThrow(AdminPermissionsStaffNotFoundException);

    // Self-modification via linked user_id must fail with 403.
    lockStaffSpy.mockResolvedValueOnce({
      id: PERMS_HARNESS_IDS.STAFF_ADMIN_SELF,
      gym_id: PERMS_HARNESS_IDS.GYM_A,
      primary_branch_id: PERMS_HARNESS_IDS.BRANCH_A1,
      user_id: PERMS_HARNESS_IDS.ACTOR_ADMIN,
      full_name: 'Self Admin',
      role_code: 'MANAGER',
      status: 'ACTIVE',
    });
    await expect(
      orchestrator.updateStaffPermission(PERMS_HARNESS_IDS.STAFF_ADMIN_SELF, { permission: 'reports.export', enabled: true }, PERMS_HARNESS_IDS.IDEM_KEY),
    ).rejects.toThrow(AdminPermissionsSelfModificationForbiddenException);

    // Protected ADMIN / SUPERADMIN target must fail with 403.
    lockStaffSpy.mockResolvedValueOnce({
      id: PERMS_HARNESS_IDS.STAFF_MANAGER,
      gym_id: PERMS_HARNESS_IDS.GYM_A,
      primary_branch_id: PERMS_HARNESS_IDS.BRANCH_A1,
      user_id: null,
      full_name: 'Other Admin',
      role_code: 'SUPERADMIN',
      status: 'ACTIVE',
    });
    await expect(
      orchestrator.resetToDefaults(PERMS_HARNESS_IDS.STAFF_MANAGER, PERMS_HARNESS_IDS.IDEM_KEY),
    ).rejects.toThrow(AdminPermissionsProtectedRoleException);
    await moduleRef.close();
  });

  it('upserts override, audits + emits event, invalidates cache strictly afterCommit, and resets cleanly', async () => {
    const { moduleRef, stubs } = await createPermissionsManagementTestModule();
    const orchestrator = moduleRef.get(AdminSecurityPermissionsManagementOrchestratorService);
    const readRepo = moduleRef.get(AdminSecurityPermissionsManagementReadRepository);
    const writeRepo = moduleRef.get(AdminSecurityPermissionsManagementWriteRepository);

    const hooks: Array<() => Promise<void> | void> = [];
    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_in, action: () => Promise<unknown>) => ({
      replayed: false,
      ...(await (action() as Promise<{ statusCode: number; body: Record<string, unknown> }>)),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) =>
      work({ manager: {}, onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn) }),
    );

    jest.spyOn(writeRepo, 'lockStaffForShare').mockResolvedValue({
      id: PERMS_HARNESS_IDS.STAFF_MANAGER,
      gym_id: PERMS_HARNESS_IDS.GYM_A,
      primary_branch_id: PERMS_HARNESS_IDS.BRANCH_A1,
      user_id: null,
      full_name: 'Aarav Manager',
      role_code: 'MANAGER',
      status: 'ACTIVE',
    });
    jest.spyOn(writeRepo, 'lockStaffOverrides').mockResolvedValue([]);
    const upsertSpy = jest.spyOn(writeRepo, 'upsertStaffOverride').mockResolvedValue();
    const auditSpy = jest.spyOn(writeRepo, 'recordEventAndAudit').mockResolvedValue();
    jest.spyOn(readRepo, 'findStaffOverridesByStaffId').mockResolvedValue([
      { permission_key: 'reports.export', is_allowed: false },
    ]);

    const res = await orchestrator.updateStaffPermission(
      PERMS_HARNESS_IDS.STAFF_MANAGER,
      { permission: 'reports.export', enabled: false },
      PERMS_HARNESS_IDS.IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.overrides).toEqual({ 'reports.export': false });
    expect(upsertSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ eventName: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED' }),
    );
    expect(stubs.redisCache.delMany).not.toHaveBeenCalled();
    await hooks[0]?.();
    expect(stubs.redisCache.delMany).toHaveBeenCalledTimes(1);
    expect(mapStaffOverridesToRag([res.body.data])).toContain('Aarav Manager');

    const softDelSpy = jest.spyOn(writeRepo, 'softDeleteStaffOverrides').mockResolvedValue(1);
    const resetRes = await orchestrator.resetToDefaults(
      PERMS_HARNESS_IDS.STAFF_MANAGER,
      PERMS_HARNESS_IDS.IDEM_KEY,
    );
    expect(resetRes.body.data).toBeNull();
    expect(softDelSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenLastCalledWith(
      {},
      expect.objectContaining({ eventName: 'PERMISSIONS.STAFF.RESET' }),
    );

    // Repeat identical override (BUG-0394) and zero-row reset (BUG-0395) emit zero duplicate events.
    auditSpy.mockClear();
    upsertSpy.mockClear();
    jest.spyOn(writeRepo, 'lockStaffOverrides').mockResolvedValueOnce([
      { permission_key: 'reports.export', is_allowed: false },
    ]);
    await orchestrator.updateStaffPermission(
      PERMS_HARNESS_IDS.STAFF_MANAGER,
      { permission: 'reports.export', enabled: false },
      PERMS_HARNESS_IDS.IDEM_KEY,
    );
    expect(upsertSpy).not.toHaveBeenCalled();
    expect(auditSpy).not.toHaveBeenCalled();

    softDelSpy.mockResolvedValueOnce(0);
    await orchestrator.resetToDefaults(PERMS_HARNESS_IDS.STAFF_MANAGER, PERMS_HARNESS_IDS.IDEM_KEY);
    expect(auditSpy).not.toHaveBeenCalled();
    await moduleRef.close();
  });
});
