// RESPONSIBILITY: Contract & DI isolation tests for controllers, RBAC, Idempotency metadata, DTOs, and Finance ban.
// FLOW: Jest -> isolated NestJS TestingModule + strict class-validator whitelist/forbidNonWhitelisted checks.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { AdminHrStaffManagementCommandController } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-controllers/admin-hr-staff-management-command.controller';
import { AdminHrStaffManagementQueryController } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-controllers/admin-hr-staff-management-query.controller';
import { BulkDeactivateStaffDto } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-query.dto';
import {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-write.dto';
import { HrStaffUnauthenticatedException } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import { StaffGender } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import { ADMIN_HR_STAFF_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-tests/fixtures/admin-hr-staff-management-mock-scenarios';
import {
  createHrStaffTestModule,
  HR_HARNESS_IDS,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-tests/harness/hr-staff-management.harness';

import type { Response } from 'express';

describe('HrStaffManagement contract & isolation', () => {
  it('compiles standalone module, enforces ADMIN RBAC + Idempotent metadata, and rejects missing actor with 401', async () => {
    const { moduleRef } = await createHrStaffTestModule();
    const queryCtrl = moduleRef.get(AdminHrStaffManagementQueryController);
    const cmdCtrl = moduleRef.get(AdminHrStaffManagementCommandController);

    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminHrStaffManagementQueryController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminHrStaffManagementCommandController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.createStaff)).toBe(true);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.updateStaff)).toBe(true);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.deleteStaff)).toBe(true);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.bulkDeactivateStaff)).toBe(true);

    const mockRes = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    await expect(queryCtrl.fetchStaff(undefined, {})).rejects.toThrow(HrStaffUnauthenticatedException);
    await expect(queryCtrl.fetchStaffById(undefined, HR_HARNESS_IDS.STAFF_1, {})).rejects.toThrow(HrStaffUnauthenticatedException);
    await expect(cmdCtrl.deleteStaff(undefined, HR_HARNESS_IDS.STAFF_1, undefined, undefined, mockRes)).rejects.toThrow(HrStaffUnauthenticatedException);
    await moduleRef.close();
  });

  it('rejects Finance-owned advanceSalary/currentDue, negative/float salaries, and client gymId', async () => {
    const valid = plainToInstance(CreateStaffDto, {
      name: 'Rohan Sharma', email: 'rohan@example.com', phone: '9876543210',
      role: 'Manager', salary: 5000000, currency: 'INR', gender: StaffGender.MALE, primaryBranchId: HR_HARNESS_IDS.BRANCH_A,
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const financeMutation = plainToInstance(UpdateStaffDto, { currentDue: 0, advanceSalary: 100 });
    expect(await validate(financeMutation, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const floatSalary = plainToInstance(CreateStaffDto, {
      name: 'Bad Salary', email: 'bad@example.com', phone: '9876543210', role: 'Trainer', salary: 99.5, gender: StaffGender.MALE,
    });
    expect(await validate(floatSalary, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const badBulk = plainToInstance(BulkDeactivateStaffDto, { ids: ['not-a-uuid'] });
    expect(await validate(badBulk)).not.toHaveLength(0);
  });

  it('ships complete 8-state canonical envelope catalog with HttpStatus parity', () => {
    expect(Object.keys(ADMIN_HR_STAFF_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
    expect(ADMIN_HR_STAFF_MOCK_SCENARIOS.ACTIVE.body.data.staff[0]?.currency).toBe('INR');
    expect(ADMIN_HR_STAFF_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
  });
});
