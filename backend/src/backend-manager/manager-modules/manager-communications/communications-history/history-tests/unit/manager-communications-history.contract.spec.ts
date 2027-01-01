// RESPONSIBILITY: Contract tests verifying DTO normalization, 8-state scenarios, RBAC metadata, and read-only boundary (Rules 12, 37, 83).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerCommHistoryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-controllers/manager-communications-history-query.controller';
import { HistoryCampaignsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-dto/manager-communications-history-query.dto';
import { HISTORY_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-tests/fixtures/manager-communications-history-mock-scenarios';

describe('ManagerCommHistory — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(HISTORY_MOCK_SCENARIOS).sort()).toEqual([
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

  it('requires MANAGER role on the read-only query controller', () => {
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, ManagerCommHistoryQueryController)).toEqual([
      UserRole.MANAGER,
    ]);
  });

  it('defaults limit to 10, normalizes blank/all filters, and rejects invalid channel', async () => {
    const valid = plainToInstance(HistoryCampaignsQueryDto, { search: '   ', channel: 'all' });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.limit).toBe(10);
    expect(valid.search).toBeUndefined();
    expect(valid.channel).toBeUndefined();

    const invalid = plainToInstance(HistoryCampaignsQueryDto, { channel: 'telegram', limit: 250 });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'channel')).toBe(true);
    expect(errors.some((e) => e.property === 'limit')).toBe(true);
  });
});
