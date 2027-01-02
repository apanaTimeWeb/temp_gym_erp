// RESPONSIBILITY: Strict TypeScript types for member_bookings_overview (1:1 with BE Unit 2 mapper).
export interface MemberBookingSession {
  readonly id: string;
  readonly scheduledAt: string;
  readonly durationMinutes: number;
  readonly status: string;
  readonly trainerName: string;
  readonly notes?: string | null;
}

export interface MemberPtAssignment {
  readonly id: string;
  readonly trainerName: string;
  readonly status: string;
  readonly totalSessions: number;
  readonly completedSessions: number;
  readonly remainingSessions: number;
  readonly startDate?: string | null;
  readonly endDate?: string | null;
}

export interface MemberDietPlan {
  readonly id: string;
  readonly title: string;
  readonly goal: string | null;
  readonly calories_target: number | null;
  readonly start_date: string;
  readonly end_date?: string | null;
}

export interface MemberWorkoutPlan {
  readonly id: string;
  readonly title: string;
  readonly goal: string | null;
  readonly level: string | null;
  readonly start_date: string;
  readonly end_date?: string | null;
}

export interface MemberBookingsPayload {
  readonly sessions: MemberBookingSession[];
  readonly ptAssignments: MemberPtAssignment[];
  readonly dietPlans: MemberDietPlan[];
  readonly workoutPlans: MemberWorkoutPlan[];
}

export interface MemberBookingsQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
