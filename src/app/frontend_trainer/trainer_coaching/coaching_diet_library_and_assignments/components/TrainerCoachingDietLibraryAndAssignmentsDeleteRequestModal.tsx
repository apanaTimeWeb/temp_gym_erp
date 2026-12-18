"use client";
// RESPONSIBILITY: Modal for trainer to request plan deletion with an audit reason sent to gym manager approval queue.
import { useRef, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureUnsavedChangesGuard';
import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export interface TrainerLibraryDeleteRequestModalProps {
  isOpen: boolean;
  plan: TrainerLibraryDietPlan | null;
  isSaving: boolean;
  errorMessage?: string;
  onClose: () => void;
  onSubmit: (reason: string, idempotencyKey: string) => Promise<void>;
}

/** Approval-gated diet plan retirement request dialog with retry-safe idempotency and focus trap. */
export default function TrainerLibraryDeleteRequestModal({
  isOpen,
  plan,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}: TrainerLibraryDeleteRequestModalProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  const dialogRef = useRef<HTMLDivElement>(null);
  const [reason, setReason] = useState('');
  const { begin, clear } = useTrainerInfrastructureIdempotencyKey();

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(reason.trim().length > 0 && !isSaving);
  const actionScope = plan ? `delete-req-${plan.id}` : 'delete-req-none';

  const handleGuardedClose = () => {
    void guardNavigation(() => {
      clear(actionScope);
      setReason('');
      onClose();
    });
  };

  useTrainerInfrastructureDialogFocusTrap({ isOpen, dialogRef, onEscape: handleGuardedClose });

  if (!isOpen || !plan) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const idempotencyKey = begin(actionScope);
    try {
      await onSubmit(reason.trim() || t('TEXT_DEFAULT_RETIREMENT_REASON'), idempotencyKey);
      clear(actionScope);
      setReason('');
    } catch {
      // Keep idempotency key and entered reason for safe retry.
    }
  };

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-4 overflow-y-auto" role="presentation">
      <div
        ref={dialogRef}
        className="my-auto bg-overlay border border-border rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-request-title"
        tabIndex={-1}
      >
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0 bg-overlay">
          <div className="flex items-center gap-2 text-warning">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            <h3 id="delete-request-title" className="text-base font-bold text-text-primary">
              {t('TEXT_REQUEST_PLAN_DELETION_TITLE')}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleGuardedClose}
            disabled={isSaving}
            aria-label={t('TEXT_CLOSE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-surface-hover text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
          {errorMessage && (
            <div className="p-3 bg-danger-bg border border-danger rounded-xl text-danger-text text-xs" role="alert">
              {errorMessage}
            </div>
          )}

          <p className="text-sm text-secondary">
            {t('TEXT_REQUESTING_DELETION_DESC')} <span className="font-semibold text-text-primary">{plan.name}</span>.
          </p>

          <div className="rounded-xl bg-warning-bg border border-warning p-3.5">
            <p className="text-xs text-warning-text leading-relaxed">
              <strong>{t('TEXT_MANAGER_APPROVAL_REQUIRED_LABEL')}</strong> {t('TEXT_MANAGER_APPROVAL_REQUIRED_BODY')}
            </p>
          </div>

          <div>
            <label htmlFor="delete-reason" className="block text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
              {t('TEXT_DELETION_REASON_LABEL')}
            </label>
            <textarea
              id="delete-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('TEXT_DELETION_REASON_PLACEHOLDER')}
              className="w-full px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-none"
            />
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleGuardedClose}
              disabled={isSaving}
              className="min-h-11 px-4 py-2 border border-border rounded-xl text-sm font-medium text-secondary hover:bg-surface-hover cursor-pointer"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-4 py-2 bg-warning-bg border border-warning text-warning-text hover:opacity-90 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {isSaving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{t('TEXT_SEND_REQUEST_TO_MANAGER')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
