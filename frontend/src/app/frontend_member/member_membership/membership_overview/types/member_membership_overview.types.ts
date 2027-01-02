// RESPONSIBILITY: Strict TypeScript types for member_membership_overview.
export interface MemberMembershipItem {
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

export interface MemberMembershipQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
