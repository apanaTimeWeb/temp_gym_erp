// RESPONSIBILITY: Strict TypeScript types for member_profile_settings.
export interface MemberProfileData {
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

export interface MemberProfileQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
