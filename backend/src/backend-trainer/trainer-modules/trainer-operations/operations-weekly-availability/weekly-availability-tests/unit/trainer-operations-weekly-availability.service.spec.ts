// RESPONSIBILITY: Unit tests covering 7-day schedule assembly, off-day CHECK normalization, validation errors, and atomic update (Rules 27, 103).
// FLOW: Jest -> createWeeklyAvailabilityHarness() -> QueryService / OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import {
  TrainerAvailabilityInvalidDaysException,
  TrainerAvailabilityInvalidTimeRangeException,
  TrainerAvailabilityStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import { TrainerAvailabilityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-orchestrator.service';
import { TrainerAvailabilityQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-query.service';
import { AVAIL_ACTIVE_DATA } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-tests/fixtures/trainer-operations-weekly-availability-mock-scenarios';
import { createWeeklyAvailabilityHarness } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-tests/harness/operations-weekly-availability.harness';
import {
  buildSeedAvailabilityRows,
  HARNESS_AVAIL_BRANCH_ID,
  HARNESS_AVAIL_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-tests/harness/operations-weekly-availability.seed';

describe('TrainerWeeklyAvailability Services', () => {
  it('returns ordered 7-day schedule merged with defaults and read-only leaves', async () => {
    const h = await createWeeklyAvailabilityHarness();
    const svc = h.moduleRef.get(TrainerAvailabilityQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce(null);
    await expect(svc.getSchedule(h.actor)).rejects.toThrow(TrainerAvailabilityStaffMissingException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({ id: HARNESS_AVAIL_STAFF_ID, primary_branch_id: HARNESS_AVAIL_BRANCH_ID });
    h.readRepo.findAvailabilityForStaff.mockResolvedValueOnce(buildSeedAvailabilityRows());
    h.readRepo.findLeavesForStaff.mockResolvedValueOnce([
      { id: 'lr-1', staff_id: HARNESS_AVAIL_STAFF_ID, start_date: '2026-12-30', end_date: '2026-12-31', reason: 'Travel', status: 'PENDING', created_at: '2026-12-20T00:00:00.000Z' },
    ]);
    const res = await svc.getSchedule(h.actor);
    expect(res.data.availability).toHaveLength(7);
    expect(res.data.availability[0]?.day).toBe('Monday');
    expect(res.data.availability[6]?.day).toBe('Sunday');
    expect(res.data.leaves).toHaveLength(1);
    expect(res.data.leaves[0]?.leaveType).toBe('Other');
  });

  it('replaces 7-day schedule atomically normalizing off-day 00:00..00:00 for PG CHECK constraint', async () => {
    const h = await createWeeklyAvailabilityHarness();
    const orch = h.moduleRef.get(TrainerAvailabilityOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({ id: HARNESS_AVAIL_STAFF_ID, primary_branch_id: HARNESS_AVAIL_BRANCH_ID });
    const slots = AVAIL_ACTIVE_DATA.availability.map((item) =>
      item.day === 'Sunday' ? { ...item, startTime: '00:00', endTime: '00:00' } : item,
    );

    const res = await orch.updateAvailability(h.actor, slots, 'k1');
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(h.writeRepo.replaceWeeklySlots).toHaveBeenCalledTimes(1);
    const writtenSlots = h.writeRepo.replaceWeeklySlots.mock.calls[0]?.[4] ?? [];
    const sunday = writtenSlots.find((s) => s.dayOfWeek === 0);
    expect(sunday).toEqual({ dayOfWeek: 0, startTime: '00:00', endTime: '00:01', isAvailable: false });
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });

  it('rejects missing days or invalid available time ranges with 400', async () => {
    const h = await createWeeklyAvailabilityHarness();
    const orch = h.moduleRef.get(TrainerAvailabilityOrchestratorService);
    await expect(orch.updateAvailability(h.actor, AVAIL_ACTIVE_DATA.availability.slice(0, 6), 'k2')).rejects.toThrow(TrainerAvailabilityInvalidDaysException);

    const badRange = AVAIL_ACTIVE_DATA.availability.map((item) =>
      item.day === 'Monday' ? { ...item, startTime: '18:00', endTime: '06:00' } : item,
    );
    await expect(orch.updateAvailability(h.actor, badRange, 'k3')).rejects.toThrow(TrainerAvailabilityInvalidTimeRangeException);
  });
});
