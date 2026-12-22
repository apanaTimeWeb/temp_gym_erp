'use client';
// RESPONSIBILITY: Canonical Individual Progress route; comparison remains in its own sibling submodule.
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerCoachingIndividualProgressLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressLocalProviders';
import TrainerCoachingIndividualProgressSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressSectionErrorBoundary';
import TrainerProgressTrackingIndividualView from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressProgressTrackingIndividualView';
import TrainerProgressTrackingModal from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressProgressTrackingModal';
import { useTrainerProgressTrackingMain } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/hooks/useTrainerCoachingIndividualProgressProgressTrackingMain';

function TrainerCoachingIndividualProgressMainContent() {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  // This canonical leaf never starts comparison-member network queries.
  const model = useTrainerProgressTrackingMain({ enableComparison: false });
  return (
    <main data-testid="trainer-canonical-coaching_individual_progress" className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6 max-w-full min-w-0">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-info" />
        <div className="relative">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_INDIVIDUAL')}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t('TEXT_BODY_MEASUREMENTS_AND_FITNESS_METRICS_OVER_TIME')}</p>
        </div>
        <button type="button" onClick={model.openAddModal} disabled={!model.selectedMemberId || model.membersQuery.isPending || model.membersQuery.isError}
          title={!model.selectedMemberId ? t('TEXT_SELECT_MEMBER') : undefined}
          className="relative h-11 min-h-11 inline-flex items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer-individual-progress-add-entry">
          <Plus size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_ADD_ENTRY')}
        </button>
      </div>
      <TrainerCoachingIndividualProgressSectionErrorBoundary
        sectionName="individual-progress"
        title={t('TEXT_SECTION_ERROR_TITLE')}
        description={t('TEXT_SECTION_ERROR_DESCRIPTION')}
        retryLabel={t('TEXT_RETRY')}
        onRetry={() => {
          model.retryMembers();
          void model.progressQuery.refetch();
        }}
      >
        <TrainerProgressTrackingIndividualView model={model} />
      </TrainerCoachingIndividualProgressSectionErrorBoundary>
      {model.showModal && <TrainerProgressTrackingModal
        editingEntry={model.editingEntry} onSave={model.handleSave}
        onClose={model.closeModal} testId="trainer-individual-progress-modal" />}
    </main>
  );
}

export default function TrainerCoachingIndividualProgressMain() {
  return (
    <TrainerCoachingIndividualProgressLocalProviders>
      <TrainerCoachingIndividualProgressMainContent />
    </TrainerCoachingIndividualProgressLocalProviders>
  );
}
