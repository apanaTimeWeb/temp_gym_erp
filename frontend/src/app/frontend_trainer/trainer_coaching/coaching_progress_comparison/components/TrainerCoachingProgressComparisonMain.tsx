// RESPONSIBILITY: Renders the comparison workflow from query-backed view models; API and comparison logic stay in hooks.
"use client";
import { useTranslations } from 'next-intl';
import TrainerCoachingProgressComparisonLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonLocalProviders';
import TrainerProgressTrackingComparisonView from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonView';
import TrainerCoachingProgressComparisonSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonSectionErrorBoundary';
import { useTrainerCoachingProgressComparisonComparisonScreen } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/hooks/useTrainerCoachingProgressComparisonComparisonScreen';

function TrainerCoachingProgressComparisonMainContent() {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const model = useTrainerCoachingProgressComparisonComparisonScreen();

  return (
    <main className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6 max-w-full min-w-0">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_COMPARE_MEMBERS')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('TEXT_PC_SUBTITLE')}</p>
      </div>
      <TrainerCoachingProgressComparisonSectionErrorBoundary
        sectionName="main"
        title={t('TEXT_PC_SECTION_ERROR_TITLE')}
        description={t('TEXT_PC_SECTION_ERROR_DESCRIPTION')}
        retryLabel={t('TEXT_RETRY')}
      >
        <TrainerProgressTrackingComparisonView model={model} />
      </TrainerCoachingProgressComparisonSectionErrorBoundary>
    </main>
  );
}

export default function TrainerCoachingProgressComparisonMain() {
  return (
    <TrainerCoachingProgressComparisonLocalProviders>
      <TrainerCoachingProgressComparisonMainContent />
    </TrainerCoachingProgressComparisonLocalProviders>
  );
}
