// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for sales-membership-growth-report.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

export interface MemGrowthDateWindow {
  readonly from: string;
  readonly to: string;
  readonly timezone: string;
}

export interface MemGrowthRawRow {
  readonly gymId: string;
  readonly gymName: string;
  readonly newMembers: number;
  readonly renewals: number;
  readonly exits: number;
  readonly activeMembers: number;
}

export interface MembershipGrowthRowView {
  readonly gymId: string;
  readonly gymName: string;
  readonly newMembers: number;
  readonly renewals: number;
  readonly exits: number;
  readonly netGrowth: number;
  readonly activeMembers: number;
}

export interface MemGrowthBranchRefView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export type MemGrowthReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly membershipGrowth: MembershipGrowthRowView[] };
  readonly requestId: string;
};

export type MemGrowthBranchRefsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly items: MemGrowthBranchRefView[] };
  readonly requestId: string;
};
