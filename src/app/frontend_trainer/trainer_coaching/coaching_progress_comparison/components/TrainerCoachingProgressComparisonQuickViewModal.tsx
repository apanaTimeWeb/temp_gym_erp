"use client";
// RESPONSIBILITY: Centered quick-view modal showing full comparison snapshot metrics for a member.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Activity, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/hooks/TrainerCoachingProgressComparisonuseTrainerInfrastructureDialogFocusTrap';
import TrainerProgressTrackingComparisonDelta from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonProgressTrackingComparisonDelta';
import { TrainerProgressTrackingFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingDisplayFormatters';
import type { TrainerProgressTrackingComparisonMemberSnapshot } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingTypes';

export interface TrainerCoachingProgressComparisonQuickViewModalProps {
  snapshot: TrainerProgressTrackingComparisonMemberSnapshot | null;
  onClose: () => void;
}

export default function TrainerCoachingProgressComparisonQuickViewModal({
  snapshot,
  onClose,
}: TrainerCoachingProgressComparisonQuickViewModalProps) {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: Boolean(snapshot) && typeof document !== 'undefined',
    dialogRef,
    onEscape: onClose,
  });

  if (!snapshot || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      data-testid="trainer_comparison-quick-view-overlay"
    >
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-comparison-quick-view-title"
        className="relative z-10 w-full max-w-lg max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="trainer_comparison-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-primary" />
        <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center font-extrabold text-lg shrink-0">
              {snapshot.memberName.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 id="trainer-comparison-quick-view-title" className="text-section-title font-extrabold text-text-primary truncate">
                {snapshot.memberName}
              </h2>
              <p className="text-xs text-secondary font-mono mt-0.5">{t('TEXT_PC_MEMBER_NUMBER', { id: snapshot.memberId })}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-secondary hover:text-text-primary flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_CLOSE_MODAL')}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_WEIGHT_KG')}</p>
              <p className="mt-1 font-bold text-text-primary">{snapshot.latestWeightKg == null ? displayValue(snapshot.latestWeightKg) : `${TrainerProgressTrackingFormatNumber(snapshot.latestWeightKg, locale)} kg`}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_BMI')}</p>
              <p className="mt-1 font-bold text-text-primary">{snapshot.latestBmi == null ? displayValue(snapshot.latestBmi) : TrainerProgressTrackingFormatNumber(snapshot.latestBmi, locale)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_BODY_FAT_PERCENT')}</p>
              <p className="mt-1 font-bold text-text-primary">{snapshot.latestBodyFatPercent == null ? '—' : `${TrainerProgressTrackingFormatNumber(snapshot.latestBodyFatPercent, locale)}%`}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_MUSCLE_MASS_KG')}</p>
              <p className="mt-1 font-bold text-text-primary">{snapshot.latestMuscleMassKg == null ? displayValue(snapshot.latestMuscleMassKg) : `${TrainerProgressTrackingFormatNumber(snapshot.latestMuscleMassKg, locale)} kg`}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase mb-1">{t('TEXT_DELTA_WEIGHT')}</p>
              <TrainerProgressTrackingComparisonDelta value={snapshot.weightChangeKg} lowerIsBetter={true} />
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase mb-1">{t('TEXT_DELTA_MUSCLE')}</p>
              <TrainerProgressTrackingComparisonDelta value={snapshot.muscleMassChange} lowerIsBetter={false} />
            </div>
          </div>
          <div className="rounded-xl border border-border bg-input p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
              <Activity size={18} strokeWidth={2} className="text-info" aria-hidden="true" /> {t('TEXT_ENTRIES')}
            </span>
            <span className="font-bold text-text-primary">{TrainerProgressTrackingFormatNumber(snapshot.totalEntries, locale)}</span>
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-card flex justify-end">
          <button type="button" onClick={onClose} className="min-h-11 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('TEXT_PC_CLOSE')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
