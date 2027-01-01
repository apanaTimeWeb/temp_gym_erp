"use client";
// RESPONSIBILITY: Screen-level member comparison view; selection and metric state remain feature presentation state.
import { useTranslations } from 'next-intl';

import TrainerProgressTrackingComparisonLoadingState from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonLoadingState';
import TrainerProgressTrackingComparisonChart from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonChart';
import TrainerProgressTrackingComparisonTable from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonTable';
import TrainerProgressTrackingMemberSelector from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingMemberSelector';
import TrainerCoachingProgressComparisonSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonSectionErrorBoundary';
import type { useTrainerCoachingProgressComparisonComparisonScreen } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/hooks/useTrainerCoachingProgressComparisonComparisonScreen';

export default function TrainerProgressTrackingComparisonView({ model }: { model: ReturnType<typeof useTrainerCoachingProgressComparisonComparisonScreen> }) {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const sectionErrorProps = {
    title: t('TEXT_PC_SECTION_ERROR_TITLE'),
    description: t('TEXT_PC_SECTION_ERROR_DESCRIPTION'),
    retryLabel: t('TEXT_RETRY'),
  };

  if (model.membersQuery.isPending) return <div role="status" className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">{t('TEXT_MEMBERS_LOADING')}</div>;
  if (model.membersQuery.isError) {
    return (
      <div className="rounded-xl border border-border bg-danger-bg p-5">
        <p role="alert" className="text-sm text-danger-text">{t('TEXT_MEMBERS_LOAD_ERROR')}</p>
        <button type="button" onClick={model.retryMembers} disabled={model.membersQuery.isFetching} className="mt-3 min-h-11 min-w-28 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
          {model.membersQuery.isFetching ? t('TEXT_RETRYING') : t('TEXT_RETRY')}
        </button>
      </div>
    );
  }
  if (model.tData.members.length === 0) return <div className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">{t('TEXT_NO_MEMBERS_AVAILABLE')}</div>;

  return (
    <>
      <TrainerCoachingProgressComparisonSectionErrorBoundary sectionName="selector" title={sectionErrorProps.title} description={sectionErrorProps.description} retryLabel={sectionErrorProps.retryLabel}>
        <TrainerProgressTrackingMemberSelector allMembers={model.tData.members} selectedIds={model.selectedComparisonIds} onToggle={model.toggleComparisonMember} />
      </TrainerCoachingProgressComparisonSectionErrorBoundary>
      {model.selectedComparisonIds.length >= 2 && model.comparisonIsPending ? (
        <TrainerProgressTrackingComparisonLoadingState />
      ) : model.selectedComparisonIds.length >= 2 && model.comparisonIsError ? (
        <div className="rounded-xl border border-border bg-danger-bg p-5">
          <p role="alert" className="text-sm text-danger-text">{t('TEXT_COMPARISON_LOAD_ERROR')}</p>
          <button type="button" onClick={model.retryComparisonQueries} className="mt-3 min-h-11 min-w-28 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('TEXT_RETRY')}
          </button>
        </div>
      ) : model.selectedComparisonIds.length >= 2 ? (
        <>
          <TrainerCoachingProgressComparisonSectionErrorBoundary sectionName="chart" title={sectionErrorProps.title} description={sectionErrorProps.description} retryLabel={sectionErrorProps.retryLabel}>
            <TrainerProgressTrackingComparisonChart snapshots={model.comparisonSnapshots} activeMetric={model.activeComparisonMetric} onMetricChange={model.setActiveComparisonMetric} />
          </TrainerCoachingProgressComparisonSectionErrorBoundary>
          <TrainerCoachingProgressComparisonSectionErrorBoundary sectionName="table" title={sectionErrorProps.title} description={sectionErrorProps.description} retryLabel={sectionErrorProps.retryLabel}>
            <TrainerProgressTrackingComparisonTable snapshots={model.comparisonSnapshots} />
          </TrainerCoachingProgressComparisonSectionErrorBoundary>
        </>
      ) : null}
    </>
  );
}
