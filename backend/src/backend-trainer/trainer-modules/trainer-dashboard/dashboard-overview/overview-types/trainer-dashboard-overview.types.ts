// RESPONSIBILITY: Owns strict TypeScript DB row and FE wire types for dashboard-overview (Rule 62).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController -> ApiSuccess<T>.

export interface RawDashboardStaffRow {
  id: string;
  primary_branch_id: string;
  full_name: string;
  branch_timezone: string | null;
}

export interface RawDashboardShiftRow {
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface RawDashboardSessionCountsRow {
  todays_sessions: string | number;
  completed_sessions: string | number;
  pending_sessions: string | number;
}

export interface RawDashboardUpcomingRow {
  id: string;
  member_name: string;
  scheduled_at: string | Date;
}

export interface RawDashboardProgressRow {
  id: string;
  member_name: string;
  recorded_date: string | Date;
  weight_grams: number | null;
}

export interface RawDashboardPlanCountRow {
  plan_name: string;
  member_count: string | number;
}

export interface RawDashboardRecentMemberRow {
  id: string;
  full_name: string;
  plan_name: string | null;
  status: string;
  joined_date: string | Date | null;
}

export interface TrainerDashboardStatsWire {
  todaysSessions: number;
  completedSessions: number;
  pendingSessions: number;
  myMembersCount: number;
  todaysAttendance: number;
  pendingWorkoutPlans: number;
  memberGoalCompletionRate: number;
  goalCompletionTrend: Array<{ month: string; rate: number }>;
  recentMemberProgress: Array<{ id: string; name: string; detail: string; time: string }>;
  upcomingSessions: Array<{ id: string; name: string; time: string; type: string }>;
  membersByPlan: Array<{ plan: string; count: number }>;
  recentMembers: Array<{ id: string; name: string; plan: string; status: string; joinDate: string }>;
  trainerProfile: { id: string; name: string; shiftStart?: string; shiftEnd?: string };
}

export interface TrainerDashboardSimpleResult<T> {
  data: T;
  message: string;
}

export interface DashboardDateWindow {
  today: string;
  todayDow: number;
  startDate: string;
  endDate: string;
}
