// RESPONSIBILITY: Owns the typed live HTTP contract for gyms_comparison benchmark reads.
// DATA FLOW: useAdminGymsComparisonLogic -> AdminGymsComparisonApi -> apiFetch -> Zod-validated ComparisonBranch[].

import { ADMIN_GYMS_COMPARISON_API } from '@/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config';
import { comparisonBranchListSchema } from '@/app/frontend_admin/admin_gyms/gyms_comparison/schemas/AdminGymsComparisonSchemas';
import { adminGymsComparisonApiFetch } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonApiResponse';
import type { ComparisonBranch } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export const AdminGymsComparisonApi = {
  fetchComparisonBranches: async () =>
    adminGymsComparisonApiFetch<ComparisonBranch[]>(ADMIN_GYMS_COMPARISON_API.base, {
      method: 'GET',
      dataSchema: comparisonBranchListSchema,
    }),
};
