// RESPONSIBILITY: Contract & DI isolation tests verifying controller RBAC, DTO validation, envelope scenarios, and standalone harness (Rules 11, 28, 83, 98, 101).
// FLOW: Jest -> compiles GymsBranchesDirectoryModule via standalone harness -> asserts controller, DTO & 8-state catalog contracts.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { AdminGymsBranchesDirectoryQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-controllers/admin-gyms-branches-directory-query.controller';
import { AdminGymsBranchesDirectoryQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-query.dto';
import { AdminGymsBranchesDirectoryUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import { AdminGymsBranchesDirectoryQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-query.service';
import { ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-tests/fixtures/admin-gyms-branches-directory-mock-scenarios';
import { createGymsBranchesDirectoryTestModule } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-tests/harness/gyms-branches-directory.harness';

describe('GymsBranchesDirectory contract & isolation', () => {
  it('compiles standalone NestJS module without monolith root AppModule', async () => {
    const moduleRef = await createGymsBranchesDirectoryTestModule();
    expect(moduleRef.get(AdminGymsBranchesDirectoryQueryController)).toBeDefined();
    expect(moduleRef.get(AdminGymsBranchesDirectoryQueryService)).toBeDefined();
    await moduleRef.close();
  });

  it('enforces @Roles(UserRole.ADMIN) at controller layer and rejects missing actor with 401', async () => {
    const roles = Reflect.getMetadata(ROLES_METADATA_KEY, AdminGymsBranchesDirectoryQueryController);
    expect(roles).toEqual([UserRole.ADMIN]);

    const moduleRef = await createGymsBranchesDirectoryTestModule();
    const controller = moduleRef.get(AdminGymsBranchesDirectoryQueryController);
    await expect(controller.fetchBranches(undefined, {})).rejects.toThrow(
      AdminGymsBranchesDirectoryUnauthenticatedException,
    );
    await expect(
      controller.fetchBranchDetail(undefined, '11111111-1111-4111-8111-111111111111', {}),
    ).rejects.toThrow(AdminGymsBranchesDirectoryUnauthenticatedException);
    await moduleRef.close();
  });

  it('validates DTO bounds, rejects malformed dates, and rejects unknown fields', async () => {
    const valid = plainToInstance(AdminGymsBranchesDirectoryQueryDto, {
      range: 'custom',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      status: 'active',
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalidDate = plainToInstance(AdminGymsBranchesDirectoryQueryDto, {
      startDate: '01-09-2026',
    });
    expect(await validate(invalidDate)).not.toHaveLength(0);

    const unknownProp = plainToInstance(AdminGymsBranchesDirectoryQueryDto, {
      gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    expect(await validate(unknownProp, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);
  });

  it('ships complete 8-state canonical envelope mock catalog with HttpStatus parity', () => {
    const keys = Object.keys(ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS).sort();
    expect(keys).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS.ACTIVE.body.data[0]?.revenue).toBe(18500000);
    expect(ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(ADMIN_GYMS_BRANCHES_MOCK_SCENARIOS.VALIDATION_ERROR.body.data).toBeNull();
  });
});
