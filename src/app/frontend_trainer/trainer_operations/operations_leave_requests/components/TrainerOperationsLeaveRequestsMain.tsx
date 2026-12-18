// RESPONSIBILITY: Composes the leave-request screen and modal views; scheduling and persistence logic stay in hooks.
"use client";
import { useTranslations } from 'next-intl';

import TrainerOperationsLeaveRequestsLocalProviders from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLocalProviders';
import TrainerScheduleLeaveRequests from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsScheduleLeaveRequests';
import TrainerScheduleRequestLeaveModal from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsScheduleRequestLeaveModal';

export default function TrainerOperationsLeaveRequestsMain() {
  const t = useTranslations('TRAINER_SCHEDULE');
  return (
    <TrainerOperationsLeaveRequestsLocalProviders>
      <main className="min-h-full space-y-6 p-4 sm:p-6 bg-page">
        <div className="relative overflow-hidden rounded-2xl border border-danger/30 bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-danger via-warning to-transparent" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_LEAVE_REQUESTS')}</h1>
          <p className="text-sm text-secondary mt-1">{t('TEXT_MANAGE_AND_TRACK_TIME_OFF')}</p>
        </div>
        <TrainerScheduleLeaveRequests />
        <TrainerScheduleRequestLeaveModal />
      </main>
    </TrainerOperationsLeaveRequestsLocalProviders>
  );
}
