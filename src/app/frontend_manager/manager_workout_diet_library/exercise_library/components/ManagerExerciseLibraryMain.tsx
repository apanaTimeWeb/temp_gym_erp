// RESPONSIBILITY: Composes the Exercise Library page and delegates catalogue querying and persistence to feature-owned components/hooks.
'use client';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import ManagerExerciseLibraryExerciseTable from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/components/ManagerExerciseLibraryExerciseTable';
import ManagerExerciseLibraryExerciseModal from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/components/ManagerExerciseLibraryExerciseModal';
import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/hooks/useManagerWorkoutPlansLogic';

export default function ExerciseLibraryMain() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const { openAddEx } = useManagerWorkoutPlansLogic();
  return (
    <section className="min-h-full space-y-5 p-4 sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#34D399] via-[#38BDF8] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_EXERCISE_LIBRARY')}</h1>
        <button type="button" onClick={openAddEx} data-testid="manager_exercise-library-add-exercise" className="relative shrink-0 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#F97316] px-4 py-2 text-sm font-semibold text-white hover:brightness-110 shadow-[0_4px_14px_rgba(255,90,31,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer w-full sm:w-auto">
          <Plus size={18} aria-hidden="true" />{t('COPY_ADD_EXERCISE')}
        </button>
      </div>
      <ManagerExerciseLibraryExerciseTable />
      <ManagerExerciseLibraryExerciseModal />
    </section>
  );
}
