// RESPONSIBILITY: Renders the Trainer Deletion Requests approval queue for Manager Library.
'use client';
import { AlertCircle, CheckCircle2, Flame, ThumbsDown, Trash2, Utensils } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerLibraryDietPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLogic';
import { ManagerLibraryDietPlansDisplayValue } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansFormatters';

export default function ManagerLibraryDietPlansDeletionRequestsView() {
  const t = useTranslations('MANAGER_LIBRARY_DIET_PLANS');
  const { pendingDeletions, approveDeletion, rejectDeletion, isPending, isFetching, isError, errorMessage, loadAll, saving } = useManagerLibraryDietPlansLogic();

  if (isPending) {
    return (
      <div className="space-y-4" role="status" aria-live="polite" aria-busy="true" aria-label={t('TEXT_DELETION_LOADING_ARIA')}>
        {['del-req-skel-a', 'del-req-skel-b'].map((id) => (
          <div key={id} className="h-36 rounded-xl border border-border bg-skeleton-base p-5 motion-safe:animate-pulse">
            <div className="h-5 w-1/3 rounded bg-skeleton-highlight" />
            <div className="mt-3 h-4 w-1/2 rounded bg-skeleton-highlight" />
            <div className="mt-4 h-8 w-1/4 rounded bg-skeleton-highlight" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        data-testid="manager_library-deletion-requests-error"
        role="alert"
        className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-danger bg-danger-bg p-6 text-center"
      >
        <p className="text-sm font-semibold text-danger-text">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
        <button
          type="button"
          disabled={Boolean(isFetching)}
          aria-busy={Boolean(isFetching)}
          onClick={() => void loadAll()}
          data-testid="manager_library-deletion-requests-retry"
          className="min-h-11 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('COPY_RETRY_1')}
        </button>
      </div>
    );
  }

  if (pendingDeletions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl bg-card border border-border">
        <div className="w-14 h-14 rounded-2xl bg-success-bg text-success-text flex items-center justify-center mb-4">
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-text-primary">{t('TEXT_NO_PENDING_DELETIONS_TITLE')}</h3>
        <p className="mt-1 text-sm text-text-secondary max-w-md">
          {t('TEXT_NO_PENDING_DELETIONS_DESC')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div>
          <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
            <span>{t('TEXT_TRAINER_DELETION_REQUESTS_TITLE')}</span>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-warning-bg text-warning-text border border-warning">
              {t('TEXT_PENDING_COUNT_BADGE', { count: pendingDeletions.length })}
            </span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            {t('TEXT_DELETION_REQUESTS_SUBTITLE')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pendingDeletions.map((diet) => (
          <article
            key={diet.id}
            data-testid={`manager-diet-deletion-request-${diet.id}`}
            className="rounded-xl border border-warning bg-card p-5 shadow-card space-y-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <h3 className="font-bold text-sm text-text-primary">{diet.name}</h3>
                  <p className="text-xs text-text-secondary">{diet.goal} · {diet.createdBy || t('TEXT_TRAINER_REQUEST_FALLBACK')}</p>
                </div>
                <span className="px-2 py-0.5 text-2xs font-semibold rounded-md bg-warning-bg text-warning-text border border-warning">
                  {t('TEXT_APPROVAL_NEEDED_BADGE')}
                </span>
              </div>

              {/* Deletion Reason Banner */}
              <div className="p-3 bg-warning-bg border border-warning rounded-lg flex items-start gap-2 text-xs text-warning-text mb-3">
                <AlertCircle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-bold">{t('TEXT_TRAINER_REASON_LABEL')}</span>{' '}
                  <span>{diet.deletionReason || t('TEXT_DEFAULT_DELETION_REASON')}</span>
                </div>
              </div>

              {/* Nutrition details */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary pt-2 border-t border-border">
                <div className="flex items-center gap-1">
                  <Flame size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
                  <Utensils size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_DELETION_MACROS_LINE', { kcal: ManagerLibraryDietPlansDisplayValue(diet.calories), protein: ManagerLibraryDietPlansDisplayValue(diet.protein), carbs: ManagerLibraryDietPlansDisplayValue(diet.carbs), fats: ManagerLibraryDietPlansDisplayValue(diet.fats), meals: diet.meals?.length ?? 0 })}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void rejectDeletion(diet.id)}
                className="min-h-11 px-3.5 py-2 border border-border rounded-lg text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`manager-reject-deletion-${diet.id}`}
              >
                <ThumbsDown size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_REJECT_REQUEST_CTA')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void approveDeletion(diet.id)}
                className="min-h-11 px-3.5 py-2 bg-danger-bg text-danger-text border border-danger hover:bg-danger hover:text-on-danger disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer rounded-lg text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                data-testid={`manager-approve-deletion-${diet.id}`}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_APPROVE_DELETION_CTA')}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

