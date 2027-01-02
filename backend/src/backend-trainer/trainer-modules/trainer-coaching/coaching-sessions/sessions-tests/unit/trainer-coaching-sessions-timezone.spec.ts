// RESPONSIBILITY: Regression tests verifying branch/tenant IANA timezone resolution instead of hardcoded Asia/Kolkata.
// FLOW: Jest --runInBand -> verifies America/New_York scheduling, date filtering, and wire formatting.

import { mapSessionRowToWire } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-mappers/trainer-coaching-sessions.mapper';
import { TrainerSessionReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-read.repository';
import { TrainerSessionOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-orchestrator.service';
import { TrainerSessionQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-query.service';
import { createSessionsHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/harness/coaching-sessions.harness';
import {
  buildSeedSessionRows,
  HARNESS_SESSION_BRANCH_ID,
  HARNESS_SESSION_GYM_ID,
  HARNESS_SESSION_ID,
  HARNESS_SESSION_MEMBER_ID,
  HARNESS_SESSION_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/harness/coaching-sessions.seed';

import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

describe('trainer-coaching-sessions timezone regressions', () => {
  it('prefers branch timezone over tenant_settings and falls back cleanly on invalid IANA zone', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ timezone: 'America/New_York' }])
      .mockResolvedValueOnce([{ timezone: 'Not/A_Zone' }])
      .mockResolvedValueOnce([{ business_timezone: 'Europe/London' }]);
    const repo = new TrainerSessionReadRepository({
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query } }),
    } as unknown as TenantDataSourceManagerService);

    expect(await repo.findTenantTimezone(HARNESS_SESSION_GYM_ID, HARNESS_SESSION_BRANCH_ID)).toBe('America/New_York');
    expect(await repo.findTenantTimezone(HARNESS_SESSION_GYM_ID, HARNESS_SESSION_BRANCH_ID)).toBe('Europe/London');
  });

  it('uses resolved branch timezone for listSessions date filter and wire formatting', async () => {
    const h = await createSessionsHarness();
    const svc = h.moduleRef.get(TrainerSessionQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Sam',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });
    h.readRepo.findTenantTimezone.mockResolvedValue('America/New_York');
    const row = { ...buildSeedSessionRows()[0]!, scheduled_at: new Date('2027-01-10T14:00:00.000Z') }; // 09:00 EST
    h.readRepo.findSessionsForTrainer.mockResolvedValueOnce([row]);

    const res = await svc.listSessions(h.actor, { date: '2027-01-10', filter: 'All' });
    expect(h.readRepo.findSessionsForTrainer).toHaveBeenCalledWith(
      HARNESS_SESSION_GYM_ID,
      HARNESS_SESSION_BRANCH_ID,
      HARNESS_SESSION_STAFF_ID,
      '2027-01-10',
      'America/New_York',
    );
    expect(res[0]?.sessionDate).toBe('2027-01-10');
    expect(res[0]?.time).toContain('9:00');
  });

  it('formats scheduledAt UTC instant using resolved tenant timezone on createSession', async () => {
    const h = await createSessionsHarness();
    const orch = h.moduleRef.get(TrainerSessionOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Sam',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });
    h.readRepo.findTenantTimezone.mockResolvedValue('America/New_York');
    h.readRepo.isMemberAssignedToTrainer.mockResolvedValueOnce(true);
    h.readRepo.hasOverlappingSession.mockResolvedValueOnce(false);
    h.writeRepo.insertSession.mockResolvedValueOnce(HARNESS_SESSION_ID);
    const seed = { ...buildSeedSessionRows()[0]!, scheduled_at: new Date('2027-01-10T14:00:00.000Z') };
    h.readRepo.findSessionById.mockResolvedValueOnce(seed);

    const out = await orch.createSession(
      h.actor,
      { memberId: HARNESS_SESSION_MEMBER_ID, date: '2027-01-10', time: '09:00 AM', duration: '60m', type: 'PT' },
      'tz-key-1',
    );
    expect(h.writeRepo.insertSession).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scheduledAt: new Date('2027-01-10T14:00:00.000Z') }),
    );
    expect(out.body.data.time).toEqual(mapSessionRowToWire(seed, 'America/New_York').time);
  });
});
