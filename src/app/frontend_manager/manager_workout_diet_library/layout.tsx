'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

const LINKS = [
  { key: 'WORKOUT_PLANS', href: '/frontend_manager/manager_workout_diet_library/workout_plan_management', testId: 'manager_manager_workout_diet_library-layout-link-workout_plan_management' },
  { key: 'ASSIGNED_PLANS', href: '/frontend_manager/manager_workout_diet_library/assigned_workout_plans', testId: 'manager_manager_workout_diet_library-layout-link-assigned_workout_plans' },
  { key: 'EXERCISE_LIBRARY', href: '/frontend_manager/manager_workout_diet_library/exercise_library', testId: 'manager_manager_workout_diet_library-layout-link-exercise_library' },
  { key: 'DIET_LIBRARY', href: '/frontend_manager/manager_workout_diet_library/library_diet_plans', testId: 'manager_manager_workout_diet_library-layout-link-library_diet_plans' },
] as const;

export default function ManagerWorkoutDietLibraryDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_WORKOUT_DIET_LIBRARY_NAVIGATION');
  const pathname = usePathname();
  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      <nav aria-label={t('SUBMODULE_NAVIGATION_LABEL')} className="border-b border-border/80 bg-header/95 dark:bg-[#0B0F19]/85 backdrop-blur-md px-3 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto manager-shell-scrollbar">
          {LINKS.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} aria-current={isActive ? 'page' : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isActive ? 'border-orange-500/45 bg-orange-500/15 text-orange-600 dark:text-orange-300 shadow-[0_2px_10px_rgba(255,90,31,0.16)]' : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'}`} data-testid={link.testId}>
                {t(link.key)}
              </Link>
            );
          })}
        </div>
      </nav>
      {children}
    </section>
  );
}
