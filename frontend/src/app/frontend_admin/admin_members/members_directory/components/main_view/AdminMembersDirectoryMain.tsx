"use client";
// RESPONSIBILITY: Main entry point for Admin Members module. Composes KPIs, toolbar, table, and profile drawer.
// DATA FLOW: feature data/state and user input → AdminMembersDirectoryMain → accessible UI/events routed to owning hooks (admin_members/members_directory/components/main_view/AdminMembersDirectoryMain.tsx)

import { useTranslations } from 'next-intl';
import AdminMembersDirectorySectionErrorBoundary from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectorySectionErrorBoundary';
import AdminMembersKPIs from '@/app/frontend_admin/admin_members/members_directory/components/kpis/AdminMembersDirectoryKPIs';
import AdminMembersToolbar from '@/app/frontend_admin/admin_members/members_directory/components/toolbar/AdminMembersDirectoryToolbar';
import AdminMembersTable from '@/app/frontend_admin/admin_members/members_directory/components/table/AdminMembersDirectoryTable';
import AdminMembersProfileDrawer from '@/app/frontend_admin/admin_members/members_directory/components/profile_drawer/AdminMembersDirectoryProfileDrawer';
import { useAdminMembersLogic } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryLogic';
import { useRouter, useSearchParams } from 'next/navigation';
import { ADMIN_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';

/**
 * AdminMembersDirectoryMain renders the admin members main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminMembersDirectoryMain: Main entry point for Admin Members module. Composes KPIs, toolbar, table, and profile drawer.
 * @dependencies Consumes AdminMembersKPIs, AdminMembersToolbar, AdminMembersTable, AdminMembersProfileDrawer, useAdminMembersLogic.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminMembersDirectoryMain() {
  const t = useTranslations();
  const { selectedMember, memberId, selectedMemberStatus, selectedMemberError, retrySelectedMember, setSelectedMember } = useAdminMembersLogic();
  const router = useRouter();
  const searchParams = useSearchParams();
  const closeMember = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('memberId');
    router.replace(`${ADMIN_MEMBERS_DIRECTORY_ROUTES.root}${next.toString() ? `?${next.toString()}` : ''}`, { scroll: false });
    setSelectedMember(null);
  };

  return (
    <main className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5">
        <header>
          <h1 className="text-2xl font-bold text-text-primary">{t('admin_members_directory_ui.page_heading')}</h1>
        </header>
        <AdminMembersDirectorySectionErrorBoundary sectionId="kpis">
          <AdminMembersKPIs />
        </AdminMembersDirectorySectionErrorBoundary>
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <AdminMembersToolbar />
          </div>
          <AdminMembersDirectorySectionErrorBoundary sectionId="table">
            <AdminMembersTable />
          </AdminMembersDirectorySectionErrorBoundary>
        </div>
      </div>

      {memberId && (
        <AdminMembersDirectorySectionErrorBoundary sectionId="drawer">
          <AdminMembersProfileDrawer
            member={selectedMember}
            status={selectedMemberStatus}
            error={selectedMemberError}
            onRetry={() => void retrySelectedMember()}
            onClose={closeMember}
          />
        </AdminMembersDirectorySectionErrorBoundary>
      )}
    </main>
  );
}
