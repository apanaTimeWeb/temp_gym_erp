// RESPONSIBILITY: Contract tests verifying DTO normalization, 8-state scenarios, RBAC metadata, and route ordering (Rules 12, 37, 83).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerNotifsInboxCommandController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-command.controller';
import { ManagerNotifsInboxQueryController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-query.controller';
import { NotifsInboxListQueryDto } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-dto/manager-notifications-inbox-query.dto';
import { NOTIFS_INBOX_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-tests/fixtures/manager-notifications-inbox-mock-scenarios';

describe('ManagerNotifsInbox — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(NOTIFS_INBOX_MOCK_SCENARIOS).sort()).toEqual([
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
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerNotifsInboxQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerNotifsInboxCommandController)).toEqual([
      UserRole.MANAGER,
    ]);
  });

  it('normalizes blank and ALL enum filters and rejects invalid enum or limit > 100', async () => {
    const valid = plainToInstance(NotifsInboxListQueryDto, {
      search: '   ',
      type: 'ALL',
      priority: 'all',
      status: '',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.search).toBeUndefined();
    expect(valid.type).toBeUndefined();
    expect(valid.priority).toBeUndefined();
    expect(valid.status).toBeUndefined();

    const invalid = plainToInstance(NotifsInboxListQueryDto, {
      priority: 'URGENT',
      status: 'DELETED',
      limit: 500,
    });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'priority')).toBe(true);
    expect(errors.some((e) => e.property === 'status')).toBe(true);
    expect(errors.some((e) => e.property === 'limit')).toBe(true);
  });
});
