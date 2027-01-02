// RESPONSIBILITY: API types and form shapes for Manager plan membership lifecycle actions.

export interface ManagerMembershipLifecycleMemberOption {
  id: string;
  name: string;
  phone: string;
  status: string;
  planName: string;
  planId: string;
  expiryDate: string;
  subscriptionStatus?: string;
  freezeFrom?: string | null;
  freezeUntil?: string | null;
}

export interface ManagerMembershipLifecycleTransferBranchOption {
  id: string;
  name: string;
}

export type ManagerMembershipLifecycleRenewalCandidate = ManagerMembershipLifecycleMemberOption;

export interface ManagerMembershipLifecycleMembershipOverview {
  memberOptions: ManagerMembershipLifecycleMemberOption[];
  renewalCandidates: ManagerMembershipLifecycleRenewalCandidate[];
  transferBranchOptions?: ManagerMembershipLifecycleTransferBranchOption[];
}

export interface ManagerMembershipLifecycleActivatePayload {
  memberId: string;
  planId: string;
  startDate: string;
  couponCode?: string;
}

export interface ManagerMembershipLifecycleRenewPayload {
  memberId: string;
  planId: string;
  newExpiryDate: string;
  couponCode?: string;
}

export interface ManagerMembershipLifecycleFreezePayload {
  memberId: string;
  freezeFrom: string;
  freezeUntil: string;
}

export interface ManagerMembershipLifecycleUnfreezePayload {
  memberId: string;
  unfreezeDate?: string;
}

export interface ManagerMembershipLifecycleCancelPayload {
  memberId: string;
  reason: string;
}

export interface ManagerMembershipLifecycleTransferPayload {
  memberId: string;
  targetBranchId: string;
  reason?: string;
}
