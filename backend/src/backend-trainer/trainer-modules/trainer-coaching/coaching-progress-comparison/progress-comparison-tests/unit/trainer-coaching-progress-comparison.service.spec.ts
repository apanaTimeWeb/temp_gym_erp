// RESPONSIBILITY: Unit tests covering multi-member comparison snapshots, authorization denial, invalid UUIDs, and trend rules (Rule 27).
// FLOW: Jest -> createComparisonHarness() -> TrainerComparisonQueryService.

import {
  TrainerComparisonInvalidMemberIdsException,
  TrainerComparisonMemberNotAssignedException,
  TrainerComparisonStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-exceptions/trainer-coaching-progress-comparison.exceptions';
import { TrainerComparisonQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-services/trainer-coaching-progress-comparison-query.service';
import { createComparisonHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-tests/harness/coaching-progress-comparison.harness';
import {
  buildSeedComparisonLogs,
  HARNESS_COMP_MEMBER_A,
  HARNESS_COMP_MEMBER_B,
  HARNESS_COMP_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-tests/harness/coaching-progress-comparison.seed';

describe('TrainerComparisonQueryService', () => {
  it('returns unwrapped member list matching ResponseInterceptor contract', async () => {
    const h = await createComparisonHarness();
    const svc = h.moduleRef.get(TrainerComparisonQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_COMP_STAFF_ID, full_name: 'Coach Arjun' });
    h.readRepo.findAssignedMembers.mockResolvedValue([
      { id: HARNESS_COMP_MEMBER_A, full_name: 'Aarav' },
    ]);

    const res = await svc.listMembers(h.actor);
    expect(Array.isArray(res)).toBe(true);
    expect(res).toEqual([{ id: HARNESS_COMP_MEMBER_A, name: 'Aarav' }]);
  });

  it('computes side-by-side snapshots matching FE trend classification', async () => {
    const h = await createComparisonHarness();
    const svc = h.moduleRef.get(TrainerComparisonQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_COMP_STAFF_ID, full_name: 'Coach Arjun' });
    h.readRepo.findAuthorizedMembersByIds.mockResolvedValue([
      { id: HARNESS_COMP_MEMBER_A, full_name: 'Aarav' },
      { id: HARNESS_COMP_MEMBER_B, full_name: 'Priya' },
    ]);
    h.readRepo.findLogsForMembers.mockResolvedValue(buildSeedComparisonLogs());

    const res = await svc.getSnapshots(h.actor, `${HARNESS_COMP_MEMBER_A},${HARNESS_COMP_MEMBER_B}`);
    expect(Array.isArray(res)).toBe(true);
    expect(res).toHaveLength(2);
    expect(res[0]?.trend).toBe('improving');
    expect(res[0]?.weightChangeKg).toBe(-3.5);
    expect(res[0]?.bodyFatChange).toBe(-2);
    expect(res[1]?.trend).toBe('insufficient');
    expect(res[1]?.weightChangeKg).toBeNull();
  });

  it('rejects empty/invalid memberIds with 400, missing staff with 403, and unassigned members with 403', async () => {
    const h = await createComparisonHarness();
    const svc = h.moduleRef.get(TrainerComparisonQueryService);

    await expect(svc.getSnapshots(h.actor, 'not-a-uuid')).rejects.toThrow(TrainerComparisonInvalidMemberIdsException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce(null);
    await expect(svc.getSnapshots(h.actor, HARNESS_COMP_MEMBER_A)).rejects.toThrow(TrainerComparisonStaffMissingException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({ id: HARNESS_COMP_STAFF_ID, full_name: 'Coach Arjun' });
    h.readRepo.findAuthorizedMembersByIds.mockResolvedValueOnce([{ id: HARNESS_COMP_MEMBER_A, full_name: 'Aarav' }]);
    await expect(svc.getSnapshots(h.actor, `${HARNESS_COMP_MEMBER_A},${HARNESS_COMP_MEMBER_B}`)).rejects.toThrow(TrainerComparisonMemberNotAssignedException);
  });
});
