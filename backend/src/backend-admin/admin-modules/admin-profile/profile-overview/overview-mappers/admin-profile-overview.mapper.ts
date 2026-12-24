// RESPONSIBILITY: Pure mapper transforming MASTER_DB user rows and TENANT_DB branch name into AdminProfileDataView.
// FLOW: Services -> mapAdminProfileData() -> JSON or RAG mapper.

import { deriveAvatarInitial } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-domain/admin-profile-overview.domain';

import type {
  AdminProfileDataView,
  AdminProfileRawRow,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';

/** Never accepts or emits password_hash or mfa_secret_encrypted. */
export function mapAdminProfileData(row: AdminProfileRawRow, branchName: string): AdminProfileDataView {
  const joinedAt = row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt);
  return {
    id: row.id,
    name: row.fullName,
    email: row.email,
    phone: row.phone ?? '',
    role: row.role,
    branchName,
    joinedAt,
    avatarInitial: deriveAvatarInitial(row.fullName),
  };
}
