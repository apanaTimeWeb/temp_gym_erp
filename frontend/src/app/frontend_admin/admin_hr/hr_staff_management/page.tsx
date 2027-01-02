"use client";
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
// Route entry for Admin HR Staff. Workflow logic stays inside this autonomous leaf.
import AdminHrStaffManagementSectionErrorBoundary from '@/app/frontend_admin/admin_hr/hr_staff_management/components/AdminHrStaffManagementSectionErrorBoundary';
import AdminHrManagementKPIs from '@/app/frontend_admin/admin_hr/hr_staff_management/components/kpis/AdminHrStaffManagementKPIs';
import AdminHrManagementStaffTable from '@/app/frontend_admin/admin_hr/hr_staff_management/components/staff_table/AdminHrStaffManagementStaffTable';
import AdminHrStaffManagementLeavesPanel from '@/app/frontend_admin/admin_hr/hr_staff_management/components/leaves/AdminHrStaffManagementLeavesPanel';
import AdminHrManagementStaffModal from '@/app/frontend_admin/admin_hr/hr_staff_management/components/staff_modal/AdminHrStaffManagementStaffModal';
import AdminHrManagementStaffProfileModal from '@/app/frontend_admin/admin_hr/hr_staff_management/components/staff_profile_modal/AdminHrStaffManagementStaffProfileModal';
import { useAdminHrStore } from '@/app/frontend_admin/admin_hr/hr_staff_management/state/useAdminHrStaffManagementStore';

export default function AdminHrStaffPage() {
  const t = useTranslations();
  const openAdd = useAdminHrStore((state) => state.openAdd);
  return <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-2xl font-bold">{t('hr.admin_hr_tabs.tab_staff')}</h1>
      <button
        type="button"
        onClick={openAdd}
        data-testid="admin_hr-toolbar-add-staff"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full sm:w-auto shrink-0"
      >
        <Plus size={18} strokeWidth={2} aria-hidden="true" />
        {t('hr.admin_hr_staff_modal.auto_bf29a33490')}
      </button>
    </header>
      <AdminHrStaffManagementSectionErrorBoundary sectionId="kpis">
        <AdminHrManagementKPIs />
      </AdminHrStaffManagementSectionErrorBoundary>
      <AdminHrStaffManagementSectionErrorBoundary sectionId="table">
        <AdminHrManagementStaffTable />
      </AdminHrStaffManagementSectionErrorBoundary>
      <AdminHrStaffManagementSectionErrorBoundary sectionId="leaves">
        <AdminHrStaffManagementLeavesPanel />
      </AdminHrStaffManagementSectionErrorBoundary>
      <AdminHrManagementStaffModal />
      <AdminHrManagementStaffProfileModal />
  </main>;
}
