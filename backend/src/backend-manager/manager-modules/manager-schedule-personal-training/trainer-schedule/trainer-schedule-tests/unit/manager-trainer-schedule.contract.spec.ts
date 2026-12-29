// RESPONSIBILITY: Contract tests for 8-state scenarios, weekday/status mapping, hours calc & RAG markdown (Rules 95, 117).
import {
  computeShiftHours,
  dayWireToDow,
  dowToDayWire,
  escapeShiftLikePattern,
  statusDbToWire,
  statusWireToDb,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-domain/manager-trainer-schedule.domain';
import {
  mapScheduleOverviewToRag,
  mapTrainerShiftDetailToRag,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-mappers/manager-trainer-schedule-rag.mapper';
import { toTrainerShiftWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-mappers/manager-trainer-schedule.mapper';
import { TrainerShiftStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';
import { SCHEDULE_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-tests/fixtures/manager-trainer-schedule-mock-scenarios';
import { buildSeededShiftRow } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-tests/harness/trainer-schedule.seed';

describe('ManagerTrainerSchedule Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(SCHEDULE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('maps weekday indices, statuses & duration hours accurately', () => {
    expect(dayWireToDow('Sunday')).toBe(0);
    expect(dayWireToDow('Monday')).toBe(1);
    expect(dowToDayWire(6)).toBe('Saturday');
    expect(statusWireToDb('Leave')).toBe(TrainerShiftStatus.LEAVE);
    expect(statusDbToWire(TrainerShiftStatus.OFF)).toBe('Off');
    expect(computeShiftHours('06:00', '14:30')).toBe(8.5);
    expect(escapeShiftLikePattern('100%_coach\\a')).toBe('100\\%\\_coach\\\\a');
  });

  it('renders RAG markdown projections cleanly', () => {
    const wire = toTrainerShiftWire(buildSeededShiftRow());
    expect(mapTrainerShiftDetailToRag(wire)).toContain('06:00 - 14:00');
    expect(
      mapScheduleOverviewToRag({
        trainers: [{ trainerId: 't1', trainerName: 'Rohan', trainerRole: 'TRAINER', isActive: true, shifts: [wire], totalShiftsPerWeek: 1, totalHoursPerWeek: 8 }],
        kpis: { totalTrainers: 1, trainersOnDutyToday: 1, trainersOnLeaveToday: 0, totalShiftsThisWeek: 1, totalClassesThisWeek: 2, avgOccupancyRate: 20, totalEnrolledMembers: 2 },
      }),
    ).toContain('Rohan');
  });
});
