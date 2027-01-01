"use client";
// RESPONSIBILITY: Centered quick-view modal showing complete attendance check-in/out metadata, method, session, and notes.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Clock, FileText, LogOut, ShieldCheck, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import {
  TrainerAttendanceFormatDate,
  TrainerAttendanceFormatNumber,
  TrainerAttendanceFormatTime,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';
import { TRAINER_ATTENDANCE_RECORD_TYPE } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureDialogFocusTrap';
import type { TrainerAttendanceRecord } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTypes';

export interface TrainerOperationsMemberAttendanceQuickViewModalProps {
  record: TrainerAttendanceRecord | null;
  onClose: () => void;
  onCheckOut?: (recordId: string) => void | Promise<void>;
}

export default function TrainerOperationsMemberAttendanceQuickViewModal({
  record,
  onClose,
  onCheckOut,
}: TrainerOperationsMemberAttendanceQuickViewModalProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: Boolean(record),
    dialogRef,
    onEscape: onClose,
  });

  if (!record || typeof document === 'undefined') return null;

  const personName = record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER
    ? (record.member?.name ?? '—')
    : (record.staff?.name ?? '—');

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trainer-member-attendance-quick-view-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      data-testid="trainer_attendance-quick-view-overlay"
    >
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        className="relative z-10 w-full max-w-lg max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog"
        data-testid="trainer_attendance-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-primary" />
        <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center font-extrabold text-lg shrink-0">
              {personName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="trainer-member-attendance-quick-view-title" className="text-section-title font-extrabold text-text-primary truncate">
                  {personName}
                </h2>
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? 'bg-info-bg text-info-text' : 'bg-success-bg text-success-text'}`}>
                  {record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? t('TEXT_MEMBER') : t('TEXT_STAFF')}
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-0.5">{t('TEXT_RECORD_ID')} #{record.id}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('TEXT_CLOSE_MODAL')}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-text-secondary uppercase flex items-center gap-1.5"><Calendar size={16} strokeWidth={2} className="text-info-text" aria-hidden="true" /> {t('TEXT_DATE')}</p>
              <p className="mt-1 font-bold text-text-primary">{TrainerAttendanceFormatDate(record.date, locale)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-text-secondary uppercase flex items-center gap-1.5"><ShieldCheck size={16} strokeWidth={2} className="text-success-text" aria-hidden="true" /> {t('TEXT_CHECK_IN_METHOD')}</p>
              <p className="mt-1 font-bold text-text-primary">{displayValue(record.checkInMethod)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-text-secondary uppercase flex items-center gap-1.5"><Clock size={16} strokeWidth={2} className="text-info-text" aria-hidden="true" /> {t('TEXT_CHECK_IN_TIME')}</p>
              <p className="mt-1 font-semibold text-text-primary">{TrainerAttendanceFormatTime(record.checkIn, locale)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs text-text-secondary uppercase flex items-center gap-1.5"><Clock size={16} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> {t('TEXT_CHECK_OUT_TIME')}</p>
              <p className="mt-1 font-semibold text-text-primary">{TrainerAttendanceFormatTime(record.checkOut, locale)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-text-secondary">{t('TEXT_MA_DURATION')} {record.sessionType ? `· ${record.sessionType}` : ''}</span>
            <span className="font-bold text-text-primary">
              {record.durationMinutes == null ? '—' : `${TrainerAttendanceFormatNumber(record.durationMinutes, locale)} ${t('TEXT_MINUTES_SHORT')}`}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-input p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1.5">
              <FileText size={16} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> {t('TEXT_NOTES_9C3BEF')}
            </p>
            <p className="text-sm text-text-primary whitespace-pre-wrap">{displayValue(record.notes)}</p>
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-header flex items-center justify-end gap-2.5">
          {!record.checkOut && onCheckOut && record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER && (
            <button
              type="button"
              onClick={() => {
                onClose();
                void onCheckOut(record.id);
              }}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl bg-warning-bg text-warning-text border border-warning text-xs font-semibold hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <LogOut size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CHECK_OUT')}
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-11 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            {t('TEXT_MA_CLOSE')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
