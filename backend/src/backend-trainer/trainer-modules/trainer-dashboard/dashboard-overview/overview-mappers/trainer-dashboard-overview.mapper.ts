// RESPONSIBILITY: Pure SQL-row to FE wire DTO mapper for TrainerDashboardStats (Rules 34, 35, 53).
// FLOW: ReadRepository slices -> mapDashboardStatsToWire -> QueryService.

import {
  computeCompletionRate,
  formatDashboardDate,
  formatDashboardTime,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-domain/trainer-dashboard-overview.domain';

import type {
  RawDashboardPlanCountRow,
  RawDashboardProgressRow,
  RawDashboardRecentMemberRow,
  RawDashboardSessionCountsRow,
  RawDashboardShiftRow,
  RawDashboardStaffRow,
  RawDashboardUpcomingRow,
  TrainerDashboardStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';

/** Assembles real DB slices into FE-contracted TrainerDashboardStatsWire (zero fake historical values). */
export function mapDashboardStatsToWire(input: {
  staff: RawDashboardStaffRow;
  shift: RawDashboardShiftRow | null;
  sessionCounts: RawDashboardSessionCountsRow | undefined;
  myMembersCount: number;
  todaysAttendance: number;
  pendingWorkoutPlans: number;
  upcomingRows: RawDashboardUpcomingRow[];
  progressRows: RawDashboardProgressRow[];
  planCounts: RawDashboardPlanCountRow[];
  recentMemberRows: RawDashboardRecentMemberRow[];
}): TrainerDashboardStatsWire {
  const completedSessions = Number(input.sessionCounts?.completed_sessions ?? 0);
  const pendingSessions = Number(input.sessionCounts?.pending_sessions ?? 0);
  const tz = input.staff.branch_timezone;
  return {
    todaysSessions: Number(input.sessionCounts?.todays_sessions ?? 0),
    completedSessions,
    pendingSessions,
    myMembersCount: Math.max(0, input.myMembersCount),
    todaysAttendance: Math.max(0, input.todaysAttendance),
    pendingWorkoutPlans: Math.max(0, input.pendingWorkoutPlans),
    memberGoalCompletionRate: computeCompletionRate(completedSessions, pendingSessions),
    goalCompletionTrend: [],
    recentMemberProgress: input.progressRows.map((row) => ({
      id: row.id,
      name: row.member_name,
      detail: row.weight_grams !== null ? `Weight logged: ${(row.weight_grams / 1000).toFixed(1)} kg` : 'Progress updated',
      time: formatDashboardDate(row.recorded_date),
    })),
    upcomingSessions: input.upcomingRows.map((row) => ({
      id: row.id,
      name: row.member_name,
      time: formatDashboardTime(row.scheduled_at, tz),
      type: 'PT',
    })),
    membersByPlan: input.planCounts.map((row) => ({ plan: row.plan_name, count: Number(row.member_count ?? 0) })),
    recentMembers: input.recentMemberRows.map((row) => ({
      id: row.id,
      name: row.full_name,
      plan: row.plan_name ?? 'Unassigned',
      status: row.status,
      joinDate: formatDashboardDate(row.joined_date),
    })),
    trainerProfile: {
      id: input.staff.id,
      name: input.staff.full_name,
      ...(input.shift?.is_available ? { shiftStart: input.shift.start_time, shiftEnd: input.shift.end_time } : {}),
    },
  };
}
