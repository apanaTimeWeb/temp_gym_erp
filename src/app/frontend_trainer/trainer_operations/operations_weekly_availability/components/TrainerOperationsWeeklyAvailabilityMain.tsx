'use client';
// RESPONSIBILITY: Canonical weekly-availability page; leave requests belong to their own leaf.
import { useTranslations } from 'next-intl';
import TrainerScheduleWeeklyAvailability from './TrainerOperationsWeeklyAvailabilityScheduleWeeklyAvailability';
export default function TrainerOperationsWeeklyAvailabilityMain() {
  const t = useTranslations('TRAINER_SCHEDULE');
  return (
    <main data-testid="trainer-canonical-operations_weekly_availability" className="min-h-full space-y-5 p-4 sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F59E0B] via-[#FB923C] to-transparent" />
        <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_WEEKLY_AVAILABILITY')}</h1>
        <p className="text-sm text-secondary mt-1">Configure recurring weekly coaching slots, break windows, and shift hours for client bookings.</p>
      </div>
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <TrainerScheduleWeeklyAvailability />
      </section>
    </main>
  );
}
