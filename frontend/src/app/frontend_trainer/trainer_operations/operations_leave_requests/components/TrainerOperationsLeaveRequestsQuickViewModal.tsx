"use client";
// RESPONSIBILITY: Centered quick-view modal showing full leave request dates, reason, manager notes, approval/rejection details, and attachments.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ExternalLink, FileText, MessageSquare, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureDialogFocusTrap';
import { isSafeLeaveAttachmentUrl } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsSafetyUtils';
import { TrainerScheduleFormatDate } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleFormatDate';
import type { TrainerScheduleLeaveRequest } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export interface TrainerOperationsLeaveRequestsQuickViewModalProps {
  leave: TrainerScheduleLeaveRequest | null;
  onClose: () => void;
  getStatusLabel: (status: string) => string;
  getStatusBadgeClass: (status: string) => string;
  getLeaveTypeLabel: (type: string) => string;
  calculateDays: (start: string, end: string) => number;
}

export default function TrainerOperationsLeaveRequestsQuickViewModal({
  leave,
  onClose,
  getStatusLabel,
  getStatusBadgeClass,
  getLeaveTypeLabel,
  calculateDays,
}: TrainerOperationsLeaveRequestsQuickViewModalProps) {
  const t = useTranslations('TRAINER_SCHEDULE');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({ isOpen: Boolean(leave), dialogRef, onEscape: onClose });

  if (!leave || typeof document === 'undefined') return null;

  const daysCount = calculateDays(leave.startDate, leave.endDate);

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      role="presentation"
      data-testid="trainer_leave-quick-view-overlay"
    >
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-leave-quick-view-title"
        className="relative z-10 w-full max-w-xl max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog"
        data-testid="trainer_leave-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-primary" />
        <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-info-bg border border-border text-info-text flex items-center justify-center shrink-0">
              <Calendar size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="trainer-leave-quick-view-title" className="text-section-title font-extrabold text-text-primary">
                  {getLeaveTypeLabel(leave.leaveType)}
                </h2>
                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadgeClass(leave.status)}`}>
                  {getStatusLabel(leave.status)}
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-0.5" title={leave.id}>
                #{leave.id.slice(0, 8).toUpperCase()} · {t('TEXT_REQUESTED_ON')}: {TrainerScheduleFormatDate(leave.createdAt, locale)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('TEXT_LR_CLOSE_MODAL_ARIA')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <div className="rounded-xl border border-border bg-input p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-text-secondary uppercase font-semibold">{t('TEXT_DATE_RANGE')}</p>
              <p className="mt-1 font-bold text-text-primary">
                {TrainerScheduleFormatDate(leave.startDate, locale)} {t('TEXT_TO')} {TrainerScheduleFormatDate(leave.endDate, locale)}
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-primary-subtle text-primary-text text-xs font-bold tabular-nums">
              {daysCount} {daysCount === 1 ? t('TEXT_DAY') : t('TEXT_DAYS')}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1.5">
              <FileText size={16} strokeWidth={2} className="text-info-text" aria-hidden="true" /> {t('TEXT_REASON')}
            </p>
            <p className="text-sm text-text-primary whitespace-pre-wrap">{leave.reason}</p>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1.5">
              <MessageSquare size={16} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> {t('TEXT_MANAGER_NOTES')}
            </p>
            <p className="text-sm text-text-secondary italic">{leave.managerNotes || t('TEXT_NO_MANAGER_NOTES')}</p>
          </div>

          {leave.rejectedReason && (
            <div className="rounded-xl border border-danger bg-danger-bg p-3.5 text-danger-text">
              <p className="text-xs font-semibold uppercase mb-1">{t('TEXT_LR_REJECTION_REASON')}</p>
              <p className="font-semibold">{leave.rejectedReason}</p>
            </div>
          )}

          {leave.approvedBy && (
            <div className="rounded-xl border border-success bg-success-bg p-3.5 text-success-text">
              <p className="text-xs font-semibold uppercase mb-1">{t('TEXT_LR_APPROVED_BY')}</p>
              <p className="font-semibold">{leave.approvedBy}</p>
            </div>
          )}

          {isSafeLeaveAttachmentUrl(leave.attachmentUrl) && (
            <a
              href={leave.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline"
            >
              <ExternalLink size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LR_VIEW_SUPPORTING_DOC')}
            </a>
          )}
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-header flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('TEXT_LR_CLOSE')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
