// RESPONSIBILITY: Renders Superadmin Platform Configuration Release Notes Main using its declared props and feature-local hooks.
'use client';

import { useTranslations } from 'next-intl';

import NotesPanel from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/features_management_release_notes_panel/SuperadminPlatformConfigurationReleaseNotesPanel';
import { SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/components/SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary';
import { useSuperadminPlatformConfigurationReleaseNotesPage } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/hooks/useSuperadminPlatformConfigurationReleaseNotesPage';

export function SuperadminPlatformConfigurationReleaseNotesMain() {
  const t = useTranslations('superadmin_platform_configuration_release_notes');
  const { form, query, isPublishing, deletingNoteId, publishNote, deleteNote } = useSuperadminPlatformConfigurationReleaseNotesPage();
  const { register, handleSubmit, formState: { errors } } = form;

  const renderPanel = () => {
    if (query.isPending) {
      return (
        <div
          role="status"
          aria-busy="true"
          className="h-64 min-w-0 max-w-full rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
        />
      );
    }
    if (query.isError) {
      return (
        <div role="alert" className="rounded-2xl border border-border bg-danger-bg p-6 text-danger-text shadow-card">
          <p>{t('ui.feature_data_could_not_be_loaded_2c1bc05')}</p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded-md border border-border px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors cursor-pointer"
            onClick={() => void query.refetch()}
          >
            {t('ui.try_again_94b8c58')}
          </button>
        </div>
      );
    }
    return (
      <NotesPanel
        notes={query.data ?? []}
        isPublishing={isPublishing}
        register={register}
        handleSubmit={handleSubmit}
        errors={errors}
        onPublishNote={publishNote}
        onDeleteNote={deleteNote}
        deletingNoteId={deletingNoteId}
      />
    );
  };

  return (
    <section className="space-y-5" data-testid="platform_configuration_release_notes-main-ready">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="text-page-title font-bold text-text-primary">{t('ui.release_notes_6cba0c4')}</h1>
      </header>
      <SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary onRetry={() => void query.refetch()}>
        {renderPanel()}
      </SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary>
    </section>
  );
}
