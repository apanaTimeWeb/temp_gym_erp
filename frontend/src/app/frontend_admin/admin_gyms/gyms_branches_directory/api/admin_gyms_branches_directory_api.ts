// RESPONSIBILITY: Owns the typed HTTP contract for Admin Branches reads and idempotent create/update/status mutations.
// DATA FLOW: feature hook/view → AdminBranchesApi → apiFetch host transport → Zod-validated ApiResponse<T> → TanStack Query cache.

import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import { branchSchema } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas';
import { adminBranchesDirectoryApiFetch as apiFetch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryApiResponse';
import type {
  Branch,
  CreateBranchPayload,
  UpdateBranchPayload,
  UpdateBranchStatusPayload,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

export const AdminBranchesApi = {
  fetchBranches: async (params?: { range?: string; startDate?: string; endDate?: string }) => {
    const search = new URLSearchParams();
    if (params?.range) search.set('range', params.range);
    if (params?.startDate) search.set('startDate', params.startDate);
    if (params?.endDate) search.set('endDate', params.endDate);
    const suffix = search.toString() ? `?${search.toString()}` : '';
    return apiFetch<Branch[]>(`${ADMIN_GYMS_BRANCHES_DIRECTORY_API.base}${suffix}`, {
      method: 'GET',
      dataSchema: branchSchema.array(),
    });
  },

  fetchBranchDetail: async (branchId: string) =>
    apiFetch<Branch>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.detail(branchId), {
      method: 'GET',
      dataSchema: branchSchema,
    }),

  createBranch: async (payload: CreateBranchPayload, idempotencyKey: string) =>
    apiFetch<Branch>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.create, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
      dataSchema: branchSchema,
    }),

  updateBranch: async (branchId: string, payload: UpdateBranchPayload, idempotencyKey: string) =>
    apiFetch<Branch>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.update(branchId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
      dataSchema: branchSchema,
    }),

  updateBranchStatus: async (
    branchId: string,
    payload: UpdateBranchStatusPayload,
    idempotencyKey: string,
  ) =>
    apiFetch<Branch>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.updateStatus(branchId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
      dataSchema: branchSchema,
    }),
};
