// RESPONSIBILITY: Unit tests for trainer dashboard parallel slice aggregation, honest zero metrics, and invalid date rejection (Rule 32).
// FLOW: Jest -> mocked ReadRepository -> real TrainerDashboardQueryService.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  TrainerDashboardInvalidDateRangeException,
  TrainerDashboardStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-exceptions/trainer-dashboard-overview.exceptions';
import { TrainerDashboardReadRepository } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-repositories/trainer-dashboard-overview-read.repository';
import { TrainerDashboardQueryService } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-services/trainer-dashboard-overview-query.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '11111111-1111-4111-8111-111111111112';
const STAFF_ID = '22222222-2222-4222-8222-222222222201';
const ACTOR: AuthenticatedActor = { userId: '99999999-9999-4999-8999-999999999901', role: UserRole.TRAINER, deviceSessionId: 'dev-1', permVersion: 1 };

function makeService(): { readRepo: jest.Mocked<TrainerDashboardReadRepository>; queryService: TrainerDashboardQueryService } {
  const tenantContext = { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }) };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn().mockResolvedValue({ id: STAFF_ID, primary_branch_id: BRANCH_ID, full_name: 'Aarav Trainer', branch_timezone: 'Asia/Kolkata' }),
    findShiftForDay: jest.fn().mockResolvedValue({ start_time: '06:00', end_time: '14:00', is_available: true }),
    findSessionCounts: jest.fn().mockResolvedValue({ todays_sessions: '4', completed_sessions: '3', pending_sessions: '1' }),
    countAssignedMembersAndPendingPlans: jest.fn().mockResolvedValue({ myMembersCount: 12, pendingWorkoutPlans: 2 }),
    countTodaysMemberAttendance: jest.fn().mockResolvedValue(7),
    findUpcomingSessions: jest.fn().mockResolvedValue([{ id: 's1', member_name: 'Neha Gupta', scheduled_at: '2026-12-28T08:30:00.000Z' }]),
    findRecentProgress: jest.fn().mockResolvedValue([{ id: 'p1', member_name: 'Rahul Sharma', recorded_date: '2026-12-28', weight_grams: 72500 }]),
    findMembersByPlan: jest.fn().mockResolvedValue([{ plan_name: 'Gold', member_count: '8' }]),
    findRecentMembers: jest.fn().mockResolvedValue([{ id: 'm1', full_name: 'Rahul Sharma', plan_name: 'Gold', status: 'ACTIVE', joined_date: '2026-12-01' }]),
  } as unknown as jest.Mocked<TrainerDashboardReadRepository>;
  return { readRepo, queryService: new TrainerDashboardQueryService(tenantContext as never, readRepo) };
}

describe('TrainerDashboardQueryService', () => {
  it('assembles real DB slices without fabricating trend data or double-wrapping the ApiSuccess envelope', async () => {
    const { queryService } = makeService();
    const res = await queryService.getStats(ACTOR, { range: 'this_month', format: 'json' });
    expect(res.todaysSessions).toBe(4);
    expect(res.memberGoalCompletionRate).toBe(75);
    expect(res.goalCompletionTrend).toEqual([]);
    expect(res.recentMemberProgress[0]?.detail).toBe('Weight logged: 72.5 kg');
    expect(res.upcomingSessions[0]?.time).toBe('14:00');
    expect(res.trainerProfile).toEqual({ id: STAFF_ID, name: 'Aarav Trainer', shiftStart: '06:00', shiftEnd: '14:00' });
    expect('data' in res).toBe(false);
  });

  it('throws 404 when trainer staff row missing and 400 on reversed custom date range', async () => {
    const { queryService, readRepo } = makeService();
    await expect(queryService.getStats(ACTOR, { range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01', format: 'json' })).rejects.toThrow(TrainerDashboardInvalidDateRangeException);
    readRepo.findTrainerStaffByUserId.mockResolvedValueOnce(null);
    await expect(queryService.getStats(ACTOR, { range: 'this_month', format: 'json' })).rejects.toThrow(TrainerDashboardStaffMissingException);
  });
});
