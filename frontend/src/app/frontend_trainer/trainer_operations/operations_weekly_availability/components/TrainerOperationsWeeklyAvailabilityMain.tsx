'use client';
// RESPONSIBILITY: Canonical weekly-availability page; leave requests belong to their own leaf.
import { useTranslations } from 'next-intl';
import TrainerOperationsWeeklyAvailabilityLocalProviders from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilityLocalProviders';
import TrainerOperationsWeeklyAvailabilitySectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilitySectionErrorBoundary';
import TrainerScheduleWeeklyAvailability from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilityScheduleWeeklyAvailability';

export default function TrainerOperationsWeeklyAvailabilityMain() {
  const t = useTranslations('TRAINER_SCHEDULE');
  return (
    <TrainerOperationsWeeklyAvailabilityLocalProviders>
      <main data-testid="trainer-canonical-operations_weekly_availability" className="min-h-full space-y-5 p-4 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_WEEKLY_AVAILABILITY')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('TEXT_WA_SUBTITLE')}</p>
        </div>
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <TrainerOperationsWeeklyAvailabilitySectionErrorBoundary sectionName={t('TEXT_WEEKLY_AVAILABILITY')}>
            <TrainerScheduleWeeklyAvailability />
          </TrainerOperationsWeeklyAvailabilitySectionErrorBoundary>
        </section>
      </main>
    </TrainerOperationsWeeklyAvailabilityLocalProviders>
  );
}
