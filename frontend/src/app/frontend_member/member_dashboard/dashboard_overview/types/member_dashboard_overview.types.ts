// RESPONSIBILITY: Declares strict TypeScript types for member_dashboard_overview.
// DATA FLOW: Shared strictly inside dashboard_overview.

export interface MemberDashboardSummary {
  readonly id: string;
  readonly memberCode: string;
  readonly fullName: string;
  readonly email: string | null;
  readonly phone: string;
  readonly status: string;
  readonly branchName: string | null;
  readonly photoUrl: string | null;
  readonly currency: string;
}

export interface MemberActiveSubscription {
  readonly id: string;
  readonly planName: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: string;
  readonly totalMinor: number;
  readonly paidMinor: number;
  readonly dueMinor: number;
  readonly currency: string;
}

export interface MemberDashboardData {
  readonly member: MemberDashboardSummary;
  readonly activeSubscription: MemberActiveSubscription | null;
  readonly visitsThisMonth: number;
  readonly totalPaidMinor: number;
  readonly totalDueMinor: number;
  readonly unreadNotifications: number;
}

export interface MemberQrCheckInResult {
  readonly alreadyCheckedIn: boolean;
  readonly id: string;
  readonly date: string;
  readonly status: string;
  readonly checkInAt: string | null;
}

export interface MemberDashboardQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
