"use client";
// RESPONSIBILITY: Client orchestrator for the branches module.
// DATA FLOW: feature data/state and user input → AdminGymsBranchesDirectoryMain → accessible UI/events routed to owning hooks (admin_branches/branches_directory/components/main_view/AdminGymsBranchesDirectoryMain.tsx)

import AdminGymsBranchesDirectorySectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/AdminGymsBranchesDirectorySectionErrorBoundary';
import AdminBranchesToolbar from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/toolbar/AdminGymsBranchesDirectoryToolbar';
import AdminBranchesCard from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/card/AdminGymsBranchesDirectoryCard';
import AdminBranchesDetailDrawer from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/detail_drawer/AdminGymsBranchesDirectoryDetailDrawer';

/**
 * AdminGymsBranchesDirectoryMain renders the admin branches main UI surface and isolates section runtime errors.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminGymsBranchesDirectoryMain() {
  return (
    <main className="min-h-full pb-10">
      <div className="p-4 sm:p-6 w-full space-y-6">
        <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="toolbar">
          <AdminBranchesToolbar />
        </AdminGymsBranchesDirectorySectionErrorBoundary>
        <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="cards">
          <AdminBranchesCard />
        </AdminGymsBranchesDirectorySectionErrorBoundary>
      </div>
      <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="detail-drawer">
        <AdminBranchesDetailDrawer />
      </AdminGymsBranchesDirectorySectionErrorBoundary>
    </main>
  );
}
