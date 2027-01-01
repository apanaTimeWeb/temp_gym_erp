// RESPONSIBILITY: Internal MASTER_DB/TENANT_DB row types and canonical API response contracts for profile-overview.
// FLOW: Repos -> Mapper -> Services -> Controllers.

export interface AdminProfileRawRow {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string | null;
  readonly role: string;
  readonly branchId: string | null;
  readonly createdAt: Date | string;
}

export interface AdminProfileCredentialRow {
  readonly id: string;
  readonly passwordHash: string;
}

export interface AdminProfileDataView {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly role: string;
  readonly branchName: string;
  readonly joinedAt: string;
  readonly avatarInitial: string;
}

export type AdminProfileEnvelope<TData> = {
  readonly success: true;
  readonly message: string;
  readonly data: TData;
  readonly requestId: string;
};

export type AdminProfileResult = AdminProfileEnvelope<AdminProfileDataView>;
export type AdminPasswordResult = AdminProfileEnvelope<null>;
