// RESPONSIBILITY: Declares strict TypeScript interfaces for member-account/account-overview (Rule 62).
// FLOW: Shared strictly inside account-overview across controllers, services, repositories, mappers, and tests.

export interface MemberIdentityRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_code: string;
  readonly full_name: string;
  readonly email: string | null;
  readonly phone: string;
  readonly status: string;
  readonly joined_date: string | null;
  readonly address: string | null;
  readonly blood_group: string | null;
  readonly emergency_contact_name: string | null;
  readonly emergency_contact_phone: string | null;
  readonly photo_url: string | null;
  readonly cached_paid_minor: number;
  readonly cached_due_minor: number;
  readonly currency: string;
  readonly branch_name: string | null;
  readonly branch_timezone: string | null;
}

export interface MemberSubscriptionPayload {
  readonly id: string;
  readonly planName: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: string;
  readonly totalMinor: number;
  readonly paidMinor: number;
  readonly dueMinor: number;
  readonly currency: string;
  readonly freezeFrom?: string | null;
  readonly freezeUntil?: string | null;
}

export interface MemberDashboardPayload {
  readonly member: {
    readonly id: string;
    readonly memberCode: string;
    readonly fullName: string;
    readonly email: string | null;
    readonly phone: string;
    readonly status: string;
    readonly branchName: string | null;
    readonly photoUrl: string | null;
    readonly currency: string;
  };
  readonly activeSubscription: MemberSubscriptionPayload | null;
  readonly visitsThisMonth: number;
  readonly totalPaidMinor: number;
  readonly totalDueMinor: number;
  readonly unreadNotifications: number;
}

export interface MemberAttendanceItemPayload {
  readonly id: string;
  readonly date: string;
  readonly status: string;
  readonly checkInAt: Date | string | null;
  readonly checkOutAt: Date | string | null;
  readonly method: string;
  readonly sessionType: string;
}

export interface MemberQrCheckInPayload {
  readonly alreadyCheckedIn: boolean;
  readonly id: string;
  readonly date: string;
  readonly status: string;
  readonly checkInAt: Date | string | null;
}

export interface MemberBookingsPayload {
  readonly sessions: ReadonlyArray<{
    readonly id: string;
    readonly scheduledAt: Date | string;
    readonly durationMinutes: number;
    readonly status: string;
    readonly trainerName: string;
    readonly notes: string | null;
  }>;
  readonly ptAssignments: ReadonlyArray<{
    readonly id: string;
    readonly trainerName: string;
    readonly status: string;
    readonly totalSessions: number;
    readonly completedSessions: number;
    readonly remainingSessions: number;
    readonly startDate: string | null;
    readonly endDate: string | null;
  }>;
  readonly dietPlans: ReadonlyArray<{
    readonly id: string;
    readonly title: string;
    readonly goal: string | null;
    readonly calories_target: number | null;
    readonly start_date: string;
    readonly end_date: string | null;
  }>;
  readonly workoutPlans: ReadonlyArray<{
    readonly id: string;
    readonly title: string;
    readonly goal: string | null;
    readonly level: string | null;
    readonly start_date: string;
    readonly end_date: string | null;
  }>;
}

export interface MemberPaymentItemPayload {
  readonly id: string;
  readonly amountMinor: number;
  readonly gstMinor: number;
  readonly discountMinor: number;
  readonly currency: string;
  readonly method: string;
  readonly status: string;
  readonly invoiceNumber: string | null;
  readonly receiptNumber: string | null;
  readonly paidAt: Date | string;
  readonly notes: string | null;
}

export interface MemberProfilePayload {
  readonly id: string;
  readonly memberCode: string;
  readonly fullName: string;
  readonly email: string | null;
  readonly phone: string;
  readonly status: string;
  readonly joinedDate: string | null;
  readonly branchName: string | null;
  readonly address: string | null;
  readonly bloodGroup: string | null;
  readonly emergencyContactName: string | null;
  readonly emergencyContactPhone: string | null;
  readonly photoUrl: string | null;
}
