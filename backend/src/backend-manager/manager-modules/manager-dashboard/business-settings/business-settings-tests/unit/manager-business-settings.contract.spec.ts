// RESPONSIBILITY: Contract tests verifying nested DTO validation, XSS sanitization, 8-state scenarios, and RBAC metadata (Rules 12, 37, 46, 83).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerBusinessSettingsCommandController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-command.controller';
import { ManagerBusinessSettingsQueryController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-query.controller';
import { UpdateBusinessSettingsDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-write.dto';
import { BUSINESS_SETTINGS_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-tests/fixtures/manager-business-settings-mock-scenarios';

describe('ManagerBusinessSettings — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(BUSINESS_SETTINGS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('requires MANAGER role on both query and command controllers', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerBusinessSettingsQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerBusinessSettingsCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
  });

  it('sanitizes HTML in gymProfile and enforces 0..365 bounds on membershipSettings', async () => {
    const valid = plainToInstance(UpdateBusinessSettingsDto, {
      gymProfile: {
        gymName: '<b>Iron Club</b>',
        address: '100 Main St',
        city: 'Pune',
        state: 'MH',
        pincode: '411001',
        phone: '9876543210',
        email: 'gym@example.com',
      },
      membershipSettings: {
        gracePeriodDays: 3,
        autoSuspendOnExpiry: true,
        autoSuspendAfterDays: 7,
        allowFreeze: true,
        maxFreezeDaysPerYear: 30,
        reminderDaysBefore: 7,
      },
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.gymProfile?.gymName).toBe('Iron Club');

    const invalid = plainToInstance(UpdateBusinessSettingsDto, {
      membershipSettings: {
        gracePeriodDays: -1,
        autoSuspendOnExpiry: true,
        autoSuspendAfterDays: 400,
        allowFreeze: true,
        maxFreezeDaysPerYear: 30,
        reminderDaysBefore: 7,
      },
    });
    const errors = await validate(invalid);
    expect(errors.length).toBeGreaterThan(0);
  });
});
