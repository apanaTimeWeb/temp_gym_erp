// RESPONSIBILITY: Fetches minimal tenant branch reference options for Admin blacklist filters and modal without sibling module imports.
// DATA FLOW: feature hook → branch reference API client → apiFetch transport → validated canonical array/items → TanStack Query cache.

import { adminBlacklistManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_members/members_blacklist_management/utils/AdminMembersBlacklistManagementApiResponse';
import { blacklistBranchReferenceSchema } from '@/app/frontend_admin/admin_members/members_blacklist_management/schemas/AdminMembersBlacklistManagementSchemas';
import { ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API } from '@/app/frontend_admin/admin_members/members_blacklist_management/config/admin_members_blacklist_management.url_config';

export interface AdminBlacklistBranchReference {
  id: string;
  name: string;
}

export const AdminBlacklistBranchReferenceApi = {
  fetchBranchReferences: () =>
    apiFetch<{ items: AdminBlacklistBranchReference[] }>(
      `${ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.branchReference}?consumer=members`,
      { method: 'GET', dataSchema: blacklistBranchReferenceSchema },
    ),
};
