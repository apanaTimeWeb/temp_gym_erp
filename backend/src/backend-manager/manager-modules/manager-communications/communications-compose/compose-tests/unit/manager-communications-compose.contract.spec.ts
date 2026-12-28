// RESPONSIBILITY: Contract tests verifying DTO validation, HTML sanitization, 8-state scenarios, and RBAC metadata (Rules 12, 37, 46, 83, 103).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerCommComposeCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-command.controller';
import { ManagerCommComposeQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-query.controller';
import { SegmentRecipientsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-query.dto';
import { SendCampaignDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-write.dto';
import { COMPOSE_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-tests/fixtures/manager-communications-compose-mock-scenarios';

describe('ManagerCommCompose — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(COMPOSE_MOCK_SCENARIOS).sort()).toEqual([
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
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerCommComposeQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerCommComposeCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
  });

  it('defaults segment query limit to 100 and caps at 100', async () => {
    const valid = plainToInstance(SegmentRecipientsQueryDto, {});
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.limit).toBe(100);

    const tooBig = plainToInstance(SegmentRecipientsQueryDto, { limit: 500 });
    expect((await validate(tooBig)).some((e) => e.property === 'limit')).toBe(true);
  });

  it('sanitizes HTML tags and rejects negative recipientCount or short titles', async () => {
    const valid = plainToInstance(SendCampaignDto, {
      title: '<b>Renewal Drive</b>',
      channel: 'whatsapp',
      segment: 'all_active',
      message: '<script>alert(1)</script>Hi {name}!',
      recipientCount: 5,
      segmentLabel: 'All Active Members',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.title).toBe('Renewal Drive');
    expect(valid.message).not.toContain('<script>');

    const invalid = plainToInstance(SendCampaignDto, {
      title: 'A',
      channel: 'whatsapp',
      segment: 'all_active',
      message: 'Hi',
      recipientCount: -1,
      segmentLabel: 'All Active Members',
    });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'title')).toBe(true);
    expect(errors.some((e) => e.property === 'recipientCount')).toBe(true);
  });
});
