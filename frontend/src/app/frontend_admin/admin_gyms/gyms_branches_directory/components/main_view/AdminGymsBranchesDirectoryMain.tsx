"use client";
// RESPONSIBILITY: Client orchestrator for the branches directory module including create/edit/status modals.
// DATA FLOW: feature data/state and user input → AdminGymsBranchesDirectoryMain → isolated section views & modals.

import AdminGymsBranchesDirectorySectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/AdminGymsBranchesDirectorySectionErrorBoundary';
import AdminBranchesCard from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/card/AdminGymsBranchesDirectoryCard';
import AdminBranchesDetailDrawer from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/detail_drawer/AdminGymsBranchesDirectoryDetailDrawer';
import AdminGymsBranchesDirectoryEquipmentPanel from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/equipment/AdminGymsBranchesDirectoryEquipmentPanel';
import AdminBranchesFormModal from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/form_modal/AdminGymsBranchesDirectoryFormModal';
import AdminBranchesStatusModal from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/status_modal/AdminGymsBranchesDirectoryStatusModal';
import AdminBranchesToolbar from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/toolbar/AdminGymsBranchesDirectoryToolbar';

/** Renders the Admin Branches directory workspace with isolated error boundaries per major section. */
export default function AdminGymsBranchesDirectoryMain() {
  return (
    <main className="min-h-full pb-10">
      <div className="w-full space-y-6 p-4 sm:p-6">
        <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="toolbar">
          <AdminBranchesToolbar />
        </AdminGymsBranchesDirectorySectionErrorBoundary>
        <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="cards">
          <AdminBranchesCard />
        </AdminGymsBranchesDirectorySectionErrorBoundary>
        <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="equipment">
          <AdminGymsBranchesDirectoryEquipmentPanel />
        </AdminGymsBranchesDirectorySectionErrorBoundary>
      </div>
      <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="detail-drawer">
        <AdminBranchesDetailDrawer />
      </AdminGymsBranchesDirectorySectionErrorBoundary>
      <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="form-modal">
        <AdminBranchesFormModal />
      </AdminGymsBranchesDirectorySectionErrorBoundary>
      <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="status-modal">
        <AdminBranchesStatusModal />
      </AdminGymsBranchesDirectorySectionErrorBoundary>
    </main>
  );
}
