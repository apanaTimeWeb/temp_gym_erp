// RESPONSIBILITY: Unit tests for team-management overview, duplicate alert rejection, and RAG redaction (Rule 101).
// FLOW: Isolated harness -> SuperadminTeamOrchestratorService & RAG mapper.

import { SuperadminTeamDuplicateAlertException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';
import { mapSuperadminTeamToRag } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-mappers/superadmin-team-rag.mapper';
import { SuperadminTeamOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-services/superadmin-team-orchestrator.service';
import { createTeamManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-tests/harness/team-management.harness';
import { buildTeamOverviewSeed } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-tests/harness/team-management.seed';

describe('SuperadminTeamOrchestratorService', () => {
  it('returns users, roles, and alerts and omits emails from RAG markdown', async () => {
    const seed = buildTeamOverviewSeed();
    const moduleRef = await createTeamManagementTestHarness({
      readRepo: { fetchTeamOverview: jest.fn().mockResolvedValue(seed) },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminTeamOrchestratorService);

    const overview = await service.getTeamOverview();
    expect(overview.users).toHaveLength(1);
    expect(overview.roles).toHaveLength(1);
    expect(overview.alerts).toHaveLength(1);

    const md = mapSuperadminTeamToRag(overview);
    expect(md).not.toContain('ops@example.com');
  });

  it('rejects duplicate trimmed alert names before opening a transaction', async () => {
    const updateAlertPreferences = jest.fn();
    const moduleRef = await createTeamManagementTestHarness({
      readRepo: {},
      writeRepo: { updateAlertPreferences },
    });
    const service = moduleRef.get(SuperadminTeamOrchestratorService);

    await expect(
      service.updateAlertPreferences(
        {
          preferences: [
            { name: 'High API Error Rate', enabled: true },
            { name: ' High API Error Rate ', enabled: false },
          ],
        },
        '550e8400-e29b-41d4-a716-446655443310',
      ),
    ).rejects.toThrow(SuperadminTeamDuplicateAlertException);
    expect(updateAlertPreferences).not.toHaveBeenCalled();
  });

  it('persists unique alert preference toggles atomically and returns null data envelope', async () => {
    const updateAlertPreferences = jest.fn().mockResolvedValue(undefined);
    const moduleRef = await createTeamManagementTestHarness({
      readRepo: {},
      writeRepo: { updateAlertPreferences },
    });
    const service = moduleRef.get(SuperadminTeamOrchestratorService);

    const res = await service.updateAlertPreferences(
      { preferences: [{ name: 'High API Error Rate', enabled: false }] },
      '550e8400-e29b-41d4-a716-446655443311',
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toBeNull();
    expect(updateAlertPreferences).toHaveBeenCalledTimes(1);
  });
});
