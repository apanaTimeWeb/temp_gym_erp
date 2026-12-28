// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, RBAC, and Idempotent metadata (Rules 12, 37, 83, 103).
// FLOW: Jest -> class-transformer/class-validator + Nest Reflector metadata + RAG masking checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerProfileAndSecurityCommandController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-command.controller';
import { ManagerProfileAndSecurityQueryController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-query.controller';
import {
  UpdateManagerPasswordDto,
  UpdateManagerProfileDto,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-write.dto';
import { mapProfileToRag } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-mappers/manager-profile-and-security-rag.mapper';
import {
  PROFILE_SECURITY_MOCK_SCENARIOS,
  SAMPLE_MANAGER_PROFILE,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-tests/fixtures/manager-profile-and-security-mock-scenarios';

describe('ManagerProfileAndSecurity — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(PROFILE_SECURITY_MOCK_SCENARIOS).sort()).toEqual([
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

  it('requires MANAGER role on both controllers and @Idempotent on both PATCH handlers', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerProfileAndSecurityQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerProfileAndSecurityCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(
      Reflect.getMetadata(
        IDEMPOTENT_METADATA_KEY,
        ManagerProfileAndSecurityCommandController.prototype.updateProfile,
      ),
    ).toBe(true);
    expect(
      Reflect.getMetadata(
        IDEMPOTENT_METADATA_KEY,
        ManagerProfileAndSecurityCommandController.prototype.updatePassword,
      ),
    ).toBe(true);
  });

  it('validates profile DTO bounds and trims whitespace', async () => {
    const valid = plainToInstance(UpdateManagerProfileDto, {
      name: '  Vikram Singh  ',
      phone: '  +91 98765 43210  ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.name).toBe('Vikram Singh');

    const invalid = plainToInstance(UpdateManagerProfileDto, { name: 'A', phone: '123' });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'name')).toBe(true);
    expect(errors.some((e) => e.property === 'phone')).toBe(true);
  });

  it('rejects short newPassword without trimming password whitespace', async () => {
    const shortDto = plainToInstance(UpdateManagerPasswordDto, {
      currentPassword: 'old',
      newPassword: 'short',
      confirmPassword: 'short',
    });
    const errors = await validate(shortDto);
    expect(errors.some((e) => e.property === 'newPassword')).toBe(true);

    const exact = plainToInstance(UpdateManagerPasswordDto, {
      currentPassword: ' oldPass1 ',
      newPassword: ' newPass123 ',
      confirmPassword: ' newPass123 ',
    });
    expect(await validate(exact)).toHaveLength(0);
    expect(exact.newPassword).toBe(' newPass123 ');
  });

  it('masks email and phone in RAG Markdown output (Rules 35, 117)', () => {
    const md = mapProfileToRag(SAMPLE_MANAGER_PROFILE);
    expect(md).toContain('# Manager Profile');
    expect(md).toContain('v***@gym.com');
    expect(md).toContain('***10');
    expect(md).not.toContain('vikram.manager@gym.com');
    expect(md).not.toContain('+919876543210');
  });
});
