// RESPONSIBILITY: Composes the leave-request screen and modal views; scheduling and persistence logic stay in hooks.
"use client";
import { useTranslations } from 'next-intl';
import TrainerScheduleLeaveRequests from './TrainerOperationsLeaveRequestsScheduleLeaveRequests';
import TrainerScheduleRequestLeaveModal from './TrainerOperationsLeaveRequestsScheduleRequestLeaveModal';

export default function TrainerOperationsLeaveRequestsMain() {
  const t = useTranslations('TRAINER_SCHEDULE');
  return (
    <main className="min-h-full space-y-6 p-4 sm:p-6 bg-page">
      <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E] via-[#F59E0B] to-transparent" />
        <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_LEAVE_REQUESTS')}</h1>
        <p className="text-sm text-secondary mt-1">{t('TEXT_MANAGE_AND_TRACK_TIME_OFF')}</p>
      </div>
      <TrainerScheduleLeaveRequests />
      <TrainerScheduleRequestLeaveModal />
    </main>
  );
}
