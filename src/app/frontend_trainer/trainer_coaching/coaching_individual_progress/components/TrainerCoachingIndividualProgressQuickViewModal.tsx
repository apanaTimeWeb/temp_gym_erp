"use client";
// RESPONSIBILITY: Centered quick-view modal showing complete body composition measurements, circumferences, and notes for a progress entry.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Activity, Calendar, Edit2, FileText, Ruler, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/hooks/TrainerCoachingIndividualProgressuseTrainerInfrastructureDialogFocusTrap';
import {
  TrainerProgressTrackingFormatDate,
  TrainerProgressTrackingFormatNumber,
} from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingDisplayFormatters';
import type { TrainerProgressTrackingProgressEntry } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTypes';

export interface TrainerCoachingIndividualProgressQuickViewModalProps {
  entry: TrainerProgressTrackingProgressEntry | null;
  onClose: () => void;
  onEdit: (entry: TrainerProgressTrackingProgressEntry) => void;
}

export default function TrainerCoachingIndividualProgressQuickViewModal({
  entry,
  onClose,
  onEdit,
}: TrainerCoachingIndividualProgressQuickViewModalProps) {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: Boolean(entry) && typeof document !== 'undefined',
    dialogRef,
    onEscape: onClose,
  });

  if (!entry || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      data-testid="trainer_progress-quick-view-overlay"
    >
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-progress-quick-view-title"
        className="relative z-10 w-full max-w-xl max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="trainer_progress-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-info" />
        <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-info-bg border border-border text-info-text flex items-center justify-center shrink-0">
              <Calendar size={20} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="trainer-progress-quick-view-title" className="text-section-title font-extrabold text-text-primary truncate">
                {TrainerProgressTrackingFormatDate(entry.date, locale)}
              </h2>
              <p className="text-xs text-secondary font-mono mt-0.5">{t('TEXT_IP_ENTRY_NUMBER', { id: entry.id })}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer"
            aria-label={t('TEXT_CLOSE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_WEIGHT_KG')}</p>
              <p className="mt-1 font-bold text-text-primary">{TrainerProgressTrackingFormatNumber(entry.weightKg, locale)} kg</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_HEIGHT_CM')}</p>
              <p className="mt-1 font-bold text-text-primary">{TrainerProgressTrackingFormatNumber(entry.heightCm, locale)} cm</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_BMI')}</p>
              <p className="mt-1 font-bold text-text-primary">{TrainerProgressTrackingFormatNumber(entry.bmi, locale)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_BODY_FAT_PERCENT')}</p>
              <p className="mt-1 font-bold text-text-primary">{entry.bodyFatPercent == null ? '—' : `${TrainerProgressTrackingFormatNumber(entry.bodyFatPercent, locale)}%`}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_MUSCLE_MASS_KG')}</p>
              <p className="mt-1 font-bold text-text-primary">{entry.muscleMassKg == null ? '—' : `${TrainerProgressTrackingFormatNumber(entry.muscleMassKg, locale)} kg`}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-secondary uppercase">{t('TEXT_WAIST_CM')}</p>
              <p className="mt-1 font-bold text-text-primary">{entry.waistCm == null ? '—' : `${TrainerProgressTrackingFormatNumber(entry.waistCm, locale)} cm`}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-secondary uppercase flex items-center gap-1.5"><Ruler size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> {t('TEXT_IP_CHEST')}</p>
              <p className="mt-1 font-semibold text-text-primary">{entry.chestCm == null ? '—' : `${TrainerProgressTrackingFormatNumber(entry.chestCm, locale)} cm`}</p>
            </div>
            <div>
              <p className="text-xs text-secondary uppercase flex items-center gap-1.5"><Activity size={18} strokeWidth={2} className="text-warning" aria-hidden="true" /> {t('TEXT_IP_HIP')}</p>
              <p className="mt-1 font-semibold text-text-primary">{entry.hipCm == null ? '—' : `${TrainerProgressTrackingFormatNumber(entry.hipCm, locale)} cm`}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5 mb-1.5">
              <FileText size={18} strokeWidth={2} className="text-info" aria-hidden="true" /> {t('TEXT_NOTES')}
            </p>
            <p className="text-sm text-text-primary whitespace-pre-wrap">{displayValue(entry.notes)}</p>
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-card flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="min-h-11 px-4 rounded-xl border border-border bg-input text-xs font-semibold text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {t('TEXT_IP_CLOSE')}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(entry);
            }}
            className="min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
          >
            <Edit2 size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_EDIT')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
