// RESPONSIBILITY: Behavioral unit tests for trainer-schedule overview, overlap guard, self-sub check & CRUD (Rules 39, 41, 103, 106).
import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  ShiftInvalidTimeRangeException,
  ShiftNotFoundException,
  ShiftOverlapException,
  ShiftQueryFailedException,
  ShiftSelfSubstituteException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import { createTrainerScheduleHarness } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-tests/harness/trainer-schedule.harness';
import {
  buildSeededShiftEntity,
  buildSeededShiftRow,
  buildSeededTrainerRow,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_SHIFT_ID,
  HARNESS_TRAINER_ID,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-tests/harness/trainer-schedule.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = { userId: HARNESS_ACTOR_ID, role: UserRole.MANAGER, deviceSessionId: '88888888-8888-4888-8888-888888888888', permVersion: 1 };
const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerTrainerSchedule', () => {
  it('fetches scoped trainer schedule overview + weekly hours and surfaces DB failures as 500', async () => {
    const h = await createTrainerScheduleHarness();
    h.readRepo.findBranchTrainers.mockResolvedValueOnce([buildSeededTrainerRow()]);
    h.readRepo.findShifts.mockResolvedValueOnce([buildSeededShiftRow({ day_of_week: 1, status: buildSeededShiftEntity().status })]);
    h.readRepo.fetchWeeklySessionMetrics.mockResolvedValueOnce({ totalClassesThisWeek: 3, totalEnrolledMembers: 3, todayDow: 1 });

    const res = await h.queryService.fetchSchedule({ format: 'json' });
    expect(h.readRepo.findBranchTrainers).toHaveBeenCalledWith(HARNESS_GYM_ID, HARNESS_BRANCH_ID, undefined);
    expect(res.trainers[0]?.totalHoursPerWeek).toBe(8);
    expect(res.kpis.totalClassesThisWeek).toBe(3);
    expect(res.kpis.trainersOnDutyToday).toBe(1);

    h.readRepo.findBranchTrainers.mockRejectedValueOnce(new Error('PG down'));
    await expect(h.queryService.fetchSchedule({ format: 'json' })).rejects.toThrow(ShiftQueryFailedException);
  });

  it('rejects invalid time window, self-substitute & overlapping active shifts with 400/409', async () => {
    const h = await createTrainerScheduleHarness();
    await expect(h.orchestrator.createShift(ACTOR, { trainerId: HARNESS_TRAINER_ID, day: 'Monday', startTime: '14:00', endTime: '06:00', status: 'Active' }, IDEM_KEY)).rejects.toThrow(ShiftInvalidTimeRangeException);
    await expect(h.orchestrator.createShift(ACTOR, { trainerId: HARNESS_TRAINER_ID, day: 'Monday', startTime: '06:00', endTime: '14:00', status: 'Active', substituteTrainerId: HARNESS_TRAINER_ID }, IDEM_KEY)).rejects.toThrow(ShiftSelfSubstituteException);

    h.readRepo.doesTrainerExistInBranch.mockResolvedValueOnce(true);
    h.readRepo.hasOverlappingActiveShift.mockResolvedValueOnce(true);
    await expect(h.orchestrator.createShift(ACTOR, { trainerId: HARNESS_TRAINER_ID, day: 'Monday', startTime: '08:00', endTime: '12:00', status: 'Active' }, IDEM_KEY)).rejects.toThrow(ShiftOverlapException);
  });

  it('creates, updates & soft-deletes shift with outbox events and post-commit cache invalidation', async () => {
    const h = await createTrainerScheduleHarness();
    h.readRepo.doesTrainerExistInBranch.mockResolvedValueOnce(true);
    h.readRepo.hasOverlappingActiveShift.mockResolvedValueOnce(false);
    h.writeRepo.insertShift.mockResolvedValueOnce(HARNESS_SHIFT_ID);
    h.readRepo.findShiftById.mockResolvedValueOnce(buildSeededShiftRow());

    const created = await h.orchestrator.createShift(ACTOR, { trainerId: HARNESS_TRAINER_ID, day: 'Monday', startTime: '06:00', endTime: '14:00', status: 'Active' }, IDEM_KEY);
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(created.body.data.day).toBe('Monday');

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededShiftEntity());
    h.readRepo.hasOverlappingActiveShift.mockResolvedValueOnce(false);
    h.writeRepo.updateShiftById.mockResolvedValueOnce(1);
    h.readRepo.findShiftById.mockResolvedValueOnce(buildSeededShiftRow({ end_time: '15:00' }));
    const updated = await h.orchestrator.updateShift(ACTOR, HARNESS_SHIFT_ID, { endTime: '15:00' }, IDEM_KEY);
    expect(updated.body.data.endTime).toBe('15:00');

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededShiftEntity());
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const deleted = await h.orchestrator.deleteShift(ACTOR, HARNESS_SHIFT_ID, IDEM_KEY);
    expect(deleted.body.data).toEqual({ id: HARNESS_SHIFT_ID });
    expect(h.redisCache.set).toHaveBeenCalledTimes(3);

    h.readRepo.findShiftById.mockResolvedValueOnce(null);
    await expect(h.queryService.findShiftByIdOrThrow(HARNESS_SHIFT_ID)).rejects.toThrow(ShiftNotFoundException);
  });
});
