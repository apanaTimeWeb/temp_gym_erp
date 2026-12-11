// RESPONSIBILITY: Composes the workout-plan-management page banner, toolbar, grid, and modal; it does not own workout-plan API transport or persistence.
'use client';
import { useTranslations } from 'next-intl';
import ManagerWorkoutPlanManagementBanner from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementBanner';
import ManagerWorkoutPlanManagementToolbar from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementToolbar';
import ManagerWorkoutPlanManagementGrid from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementGrid';
import ManagerWorkoutPlanManagementModal from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementModal';

export default function WorkoutPlanManagementMain() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  return (
    <section className="min-h-full space-y-5 p-4 sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-orange-500/35 bg-card dark:bg-gradient-to-br dark:from-[#2B1513] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FB923C] via-[#FF5A1F] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_WORKOUT_MANAGEMENT')}</h1>
      </div>
      <ManagerWorkoutPlanManagementBanner />
      <ManagerWorkoutPlanManagementToolbar />
      <ManagerWorkoutPlanManagementGrid />
      <ManagerWorkoutPlanManagementModal />
    </section>
  );
}
