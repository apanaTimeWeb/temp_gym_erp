// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards on both endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminTeamController } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-controllers/superadmin-team.controller';
import { SuperadminTeamUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';
import { createTeamManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-tests/harness/team-management.harness';
import { TeamManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/team-management.module';

import type { Response } from 'express';

describe('SuperadminTeam contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, TeamManagementModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across both endpoints', async () => {
    const moduleRef = await createTeamManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const c = moduleRef.get(SuperadminTeamController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;

    await expect(c.getTeamOverview(undefined)).rejects.toThrow(
      SuperadminTeamUnauthenticatedException,
    );
    await expect(
      c.updateAlerts(
        undefined,
        { preferences: [{ name: 'Backup failure', enabled: false }] },
        '550e8400-e29b-41d4-a716-446655443310',
        undefined,
        res,
      ),
    ).rejects.toThrow(SuperadminTeamUnauthenticatedException);
  });
});
