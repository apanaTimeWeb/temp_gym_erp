// RESPONSIBILITY: Contract tests verifying DTO validation, HTML sanitization, 8-state scenarios, and RBAC metadata (Rules 12, 37, 46, 83, 103).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerCommChurnRecoveryCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-command.controller';
import { ManagerCommChurnRecoveryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-query.controller';
import { ChurnedMembersQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-query.dto';
import { SendWinBackMessageDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-write.dto';
import {
  CHURN_RECOVERY_MOCK_SCENARIOS,
  CHURN_RECOVERY_SEED_IDS,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-tests/fixtures/manager-communications-churn-recovery-mock-scenarios';

describe('ManagerCommChurnRecovery — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(CHURN_RECOVERY_MOCK_SCENARIOS).sort()).toEqual([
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
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerCommChurnRecoveryQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerCommChurnRecoveryCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
  });

  it('normalizes empty and "all" reason filters and defaults limit to 100', async () => {
    const dto = plainToInstance(ChurnedMembersQueryDto, { reason: 'all', search: '   ' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.reason).toBeUndefined();
    expect(dto.search).toBeUndefined();
    expect(dto.limit).toBe(100);
  });

  it('sanitizes HTML tags and rejects overly short win-back messages', async () => {
    const valid = plainToInstance(SendWinBackMessageDto, {
      memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
      memberName: '<b>Ravi</b>',
      phone: '9876543222',
      email: 'ravi@example.com',
      channel: 'whatsapp',
      templateTier: '7_days',
      message: '<script>alert(1)</script>Come back and save today!',
      subject: '',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.memberName).toBe('Ravi');
    expect(valid.message).not.toContain('<script>');

    const invalid = plainToInstance(SendWinBackMessageDto, {
      memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
      memberName: 'Ravi',
      phone: '9876543222',
      email: '',
      channel: 'whatsapp',
      templateTier: '7_days',
      message: 'short',
      subject: '',
    });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'message')).toBe(true);
  });
});
