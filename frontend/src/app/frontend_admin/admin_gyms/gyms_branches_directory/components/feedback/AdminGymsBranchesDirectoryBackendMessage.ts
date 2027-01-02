// RESPONSIBILITY: Extracts an already-provided backend/application message without inventing user-facing copy.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/feedback/AdminNavigationLayoutBackendMessage.ts)

import { getSafeBranchesDirectoryErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = getSafeBranchesDirectoryErrorMessage(error, '');
  return safe || null;
}
