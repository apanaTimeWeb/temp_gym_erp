// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, and RBAC metadata (Rules 12, 37, 83).
// FLOW: Jest -> class-transformer/class-validator + Nest metadata checks.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview-query.controller';
import { DashboardOverviewStatsQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview-query.dto';
import { DASHBOARD_OVERVIEW_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-mock-scenarios';

describe('ManagerDashboardOverview — Contract & Validation Tests', () => {
  it('enforces all 8 canonical mock scenario states', () => {
    expect(Object.keys(DASHBOARD_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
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
    expect(
      Reflect.getMetadata(ROLES_METADATA_KEY, ManagerDashboardOverviewQueryController),
    ).toEqual([UserRole.MANAGER]);
  });

  it('defaults query values and rejects invalid range or limit > 50', async () => {
    const valid = plainToInstance(DashboardOverviewStatsQueryDto, {
      recentMembersSearch: '   ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.range).toBe('this_month');
    expect(valid.recentMembersLimit).toBe(5);
    expect(valid.recentMembersSearch).toBeUndefined();

    const invalid = plainToInstance(DashboardOverviewStatsQueryDto, {
      range: 'invalid_preset',
      recentMembersLimit: 200,
    });
    const errors = await validate(invalid);
    expect(errors.some((e) => e.property === 'range')).toBe(true);
    expect(errors.some((e) => e.property === 'recentMembersLimit')).toBe(true);
  });
});
