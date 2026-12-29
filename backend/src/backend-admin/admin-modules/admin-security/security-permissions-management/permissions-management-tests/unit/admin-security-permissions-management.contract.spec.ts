// RESPONSIBILITY: Contract & DI isolation tests for controllers, RBAC, Idempotency metadata, DTO allowlist, and 8-state catalog.
// FLOW: Jest -> isolated NestJS TestingModule + strict class-validator checks.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';
import { HEADERS_METADATA } from '@nestjs/common/constants';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { AdminSecurityPermissionsManagementCommandController } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-controllers/admin-security-permissions-management-command.controller';
import { AdminSecurityPermissionsManagementQueryController } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-controllers/admin-security-permissions-management-query.controller';
import { UpdateStaffPermissionDto } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-dto/admin-security-permissions-management.dto';
import { AdminPermissionsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import { ADMIN_PERMISSIONS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-tests/fixtures/admin-security-permissions-management-mock-scenarios';
import {
  createPermissionsManagementTestModule,
  PERMS_HARNESS_IDS,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-tests/harness/security-permissions-management.harness';

import type { Response } from 'express';

describe('SecurityPermissionsManagement contract & isolation', () => {
  it('compiles standalone module, enforces ADMIN RBAC + Idempotent metadata, and rejects missing actor with 401', async () => {
    const { moduleRef } = await createPermissionsManagementTestModule();
    const queryCtrl = moduleRef.get(AdminSecurityPermissionsManagementQueryController);
    const cmdCtrl = moduleRef.get(AdminSecurityPermissionsManagementCommandController);

    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminSecurityPermissionsManagementQueryController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminSecurityPermissionsManagementCommandController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(HEADERS_METADATA, queryCtrl.fetchPermissions)).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    expect(Reflect.getMetadata(HEADERS_METADATA, queryCtrl.fetchOverrides)).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.updateStaffPermission)).toBe(true);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.resetToDefaults)).toBe(true);

    const mockRes = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    await expect(queryCtrl.fetchPermissions(undefined, {})).rejects.toThrow(AdminPermissionsUnauthenticatedException);
    await expect(queryCtrl.fetchOverrides(undefined, {})).rejects.toThrow(AdminPermissionsUnauthenticatedException);
    await expect(
      cmdCtrl.updateStaffPermission(
        undefined,
        PERMS_HARNESS_IDS.STAFF_MANAGER,
        { permission: 'reports.export', enabled: false },
        undefined,
        undefined,
        mockRes,
      ),
    ).rejects.toThrow(AdminPermissionsUnauthenticatedException);
    await expect(
      cmdCtrl.resetToDefaults(undefined, PERMS_HARNESS_IDS.STAFF_MANAGER, undefined, undefined, mockRes),
    ).rejects.toThrow(AdminPermissionsUnauthenticatedException);
    await moduleRef.close();
  });

  it('enforces 19-key catalog allowlist and rejects superadmin or unknown keys', async () => {
    const valid = plainToInstance(UpdateStaffPermissionDto, { permission: 'reports.export', enabled: false });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const superadminAttempt = plainToInstance(UpdateStaffPermissionDto, { permission: 'superadmin.tenants.delete', enabled: true });
    expect(await validate(superadminAttempt, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const wildcardAttempt = plainToInstance(UpdateStaffPermissionDto, { permission: '*', enabled: true });
    expect(await validate(wildcardAttempt, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const extraProp = plainToInstance(UpdateStaffPermissionDto, {
      permission: 'members.view',
      enabled: true,
      gymId: PERMS_HARNESS_IDS.GYM_B,
    });
    expect(await validate(extraProp, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);
  });

  it('ships complete 8-state canonical envelope catalog with HttpStatus parity', () => {
    expect(Object.keys(ADMIN_PERMISSIONS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(ADMIN_PERMISSIONS_MOCK_SCENARIOS.FORBIDDEN.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(ADMIN_PERMISSIONS_MOCK_SCENARIOS.ACTIVE.body.data[0]?.role).toBe('MANAGER');
  });
});
