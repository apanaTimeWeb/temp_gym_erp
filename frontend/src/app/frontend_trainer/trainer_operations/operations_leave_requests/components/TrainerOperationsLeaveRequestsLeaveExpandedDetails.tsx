"use client";

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { isSafeLeaveAttachmentUrl } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsSafetyUtils';
import { TrainerScheduleFormatDate } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleFormatDate';
import type { TrainerScheduleLeaveRequest } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export interface TrainerOperationsLeaveRequestsLeaveExpandedDetailsProps {
  leave: TrainerScheduleLeaveRequest;
  locale: string;
  daysCount: number;
  statusBadgeClass: string;
  leaveTypeLabel: string;
  statusLabel: string;
  onClose: () => void;
}

export function TrainerOperationsLeaveRequestsLeaveExpandedDetails({
  leave,
  locale,
  daysCount,
  statusBadgeClass,
  leaveTypeLabel,
  statusLabel,
  onClose,
}: TrainerOperationsLeaveRequestsLeaveExpandedDetailsProps) {
  const t = useTranslations('TRAINER_SCHEDULE');

  return (
    <div
      id={`trainer-schedule-leave-details-${leave.id}`}
      className="p-5 border-l-4 border-l-primary bg-card space-y-4 shadow-inner"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-text-primary font-mono" title={leave.id}>#{leave.id.slice(0, 8).toUpperCase()}</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-input text-text-primary border border-border">
            {leaveTypeLabel}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass}`}>
            {statusLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="min-h-11 px-3 text-xs text-text-secondary hover:text-primary-text rounded hover:bg-input cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('TEXT_COLLAPSE')}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 text-xs">
        <div className="p-3 rounded-xl bg-input border border-border">
          <span className="font-semibold text-text-secondary uppercase block mb-1">
            {t('TEXT_DATE_RANGE')}
          </span>
          <p className="text-sm font-bold text-text-primary">
            {TrainerScheduleFormatDate(leave.startDate, locale)} {t('TEXT_TO')}{' '}
            {TrainerScheduleFormatDate(leave.endDate, locale)}
            <span className="text-text-secondary ms-1.5 font-normal text-xs">
              ({daysCount} {daysCount === 1 ? t('TEXT_DAY') : t('TEXT_DAYS')})
            </span>
          </p>
        </div>
        <div className="p-3 rounded-xl bg-input border border-border">
          <span className="font-semibold text-text-secondary uppercase block mb-1">
            {t('TEXT_REASON')}
          </span>
          <p className="text-sm text-text-primary font-medium">{leave.reason}</p>
        </div>
        <div className="p-3 rounded-xl bg-input border border-border">
          <span className="font-semibold text-text-secondary uppercase block mb-1">
            {t('TEXT_MANAGER_NOTES')}
          </span>
          <p className="text-sm text-text-secondary italic">
            {leave.managerNotes || t('TEXT_NO_MANAGER_NOTES')}
          </p>
        </div>
        {leave.rejectedReason && (
          <div className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text">
            <span className="font-semibold uppercase block mb-1 text-xs">
              {t('TEXT_LR_REJECTION_REASON')}
            </span>
            <p className="text-sm font-semibold">{leave.rejectedReason}</p>
          </div>
        )}
        {leave.approvedBy && (
          <div className="p-3 rounded-xl bg-success-bg border border-success text-success-text">
            <span className="font-semibold uppercase block mb-1 text-xs">
              {t('TEXT_LR_APPROVED_BY')}
            </span>
            <p className="text-sm font-semibold">{leave.approvedBy}</p>
          </div>
        )}
        {isSafeLeaveAttachmentUrl(leave.attachmentUrl) && (
          <div className="p-3 rounded-xl bg-input border border-border md:col-span-3">
            <span className="font-semibold text-text-secondary uppercase block mb-1">
              {t('TEXT_LR_SUPPORTING_DOCUMENT')}
            </span>
            <a
              href={leave.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline"
            >
              <ExternalLink size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LR_VIEW_SUPPORTING_DOC')}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export const TrainerLeaveExpandedDetails = TrainerOperationsLeaveRequestsLeaveExpandedDetails;
export type TrainerLeaveExpandedDetailsProps = TrainerOperationsLeaveRequestsLeaveExpandedDetailsProps;
