"use client";
// RESPONSIBILITY: Entry component for the Settings module. Wraps the UI in the context provider and handles page layout.
// DATA FLOW: feature data/state and user input → AdminSettingsManagementMain → accessible UI/events routed to owning hooks (admin_settings/settings_management/components/main_view/AdminSettingsManagementMain.tsx)

import { useTranslations } from 'next-intl';
import AdminSettingsContent from '@/app/frontend_admin/admin_settings/settings_management/components/content/AdminSettingsManagementContent';
import AdminSettingsBanner from '@/app/frontend_admin/admin_settings/settings_management/components/banner/AdminSettingsManagementBanner';
import { AdminSettingsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_settings/settings_management/components/shell/AdminSettingsManagementSectionErrorBoundary';


/**
 * AdminSettingsManagementMain renders the admin settings main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminSettingsManagementMain: Entry component for the Settings module. Wraps the UI in the context provider and handles page layout.
 * @dependencies Consumes AdminSettingsContent, AdminSettingsBanner.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminSettingsManagementMain() {
  const t = useTranslations('settings');
  return (
    <div className="min-h-full pb-10 settings-module bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-6">
        <h1 className="sr-only">{t('admin_settings_general.text_71dd223f6b')}</h1>
        <AdminSettingsManagementSectionErrorBoundary sectionName="content">
          <AdminSettingsContent />
        </AdminSettingsManagementSectionErrorBoundary>
        <AdminSettingsManagementSectionErrorBoundary sectionName="banner">
          <AdminSettingsBanner />
        </AdminSettingsManagementSectionErrorBoundary>
      </div>
    </div>
  );
}
