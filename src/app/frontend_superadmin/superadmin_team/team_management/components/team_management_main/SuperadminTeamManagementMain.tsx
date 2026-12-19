// RESPONSIBILITY: Orchestrates the Superadmin Platform Team page and isolates sections with Error Boundaries.
'use client';

import { useTranslations } from 'next-intl';

import SuperadminTeamManagementSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_team/team_management/components/SuperadminTeamManagementSectionErrorBoundary';
import SuperadminTeamMembersPanel from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_dashboard_widgets/SuperadminTeamManagementMembersPanel';
import SuperadminTeamPageHeader from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_dashboard_widgets/SuperadminTeamManagementPageHeader';
import SuperadminTeamRolesAndAlertPreferencesPanel from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_dashboard_widgets/SuperadminTeamManagementRolesAndAlertPreferencesPanel';
import SuperadminTeamSummaryCards from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_dashboard_widgets/SuperadminTeamManagementSummaryCards';
import { useSuperadminTeamManagementPage } from '@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementPage';

/**
 * @description Orchestrates Platform Team loading, error/retry, summary KPIs, members table, and alert preferences.
 * @dependencies Uses useSuperadminTeamManagementPage and section-level Error Boundaries.
 * @edge-case Isolates render failures so a panel error does not crash sibling sections.
 */
export default function SuperadminTeamManagementMain() {
  const t = useTranslations('superadmin_team');
  const { data, isPending, isFetching, isError, refetch } = useSuperadminTeamManagementPage();

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true" data-testid="superadmin_team-superadmin-team-main-page">
        <div className="h-32 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-96 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        className="rounded-xl border border-danger-text bg-danger-bg p-5"
        role="alert"
        data-testid="superadmin_team-main-error-state"
      >
        <p className="font-semibold text-danger-text">
          {t('ui.platform_team_data_could_not_be_loaded_3e52e50b')}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-3 rounded-md border border-danger-text bg-card px-3 py-2 text-sm text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 min-h-11 min-w-11 cursor-pointer"
          data-testid="superadmin_team-superadmin-team-main-superadmin-team-main-retry"
        >
          {isFetching ? t('ui.refreshing_team_data') : t('ui.retry_6327b4e5')}
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-w-0 space-y-6"
      aria-busy={isFetching}
      data-testid="superadmin_team-superadmin-team-main-page-ready"
    >
      {isFetching ? (
        <p className="text-sm text-text-secondary" role="status">
          {t('ui.refreshing_team_data')}
        </p>
      ) : null}
      <SuperadminTeamPageHeader />
      <SuperadminTeamManagementSectionErrorBoundary sectionName="summary_cards">
        <SuperadminTeamSummaryCards data={data} />
      </SuperadminTeamManagementSectionErrorBoundary>
      <SuperadminTeamManagementSectionErrorBoundary sectionName="members_panel">
        <SuperadminTeamMembersPanel data={data} />
      </SuperadminTeamManagementSectionErrorBoundary>
      <SuperadminTeamManagementSectionErrorBoundary sectionName="roles_and_alert_preferences">
        <SuperadminTeamRolesAndAlertPreferencesPanel data={data} />
      </SuperadminTeamManagementSectionErrorBoundary>
    </div>
  );
}
