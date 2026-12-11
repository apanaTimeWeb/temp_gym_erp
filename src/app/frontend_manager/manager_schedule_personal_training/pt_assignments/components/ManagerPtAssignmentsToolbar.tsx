// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';
import { UserPlus, CalendarPlus } from 'lucide-react';

import type { ManagerPtAssignmentsToolbarProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_toolbar.types';

/**
 * @description Renders the PT page heading and the primary assignment CTA. It owns presentation only; assignment state remains in the parent feature hook.
 * @dependencies Receives translated text and callback props from ManagerPtAssignmentsMain.
 * @edge-case Keeps the CTA keyboard-accessible and usable at narrow widths.
 */
export default function ManagerPtAssignmentsToolbar({ title, subtitle, actionLabel, onAssign, onScheduleSession }: ManagerPtAssignmentsToolbarProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#06B6D4] to-transparent" />
      <div className="relative min-w-0">
        <h1 className="text-page-title font-extrabold tracking-tight text-text-primary">{title}</h1>
        <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
      </div>
      <div className="relative flex flex-wrap items-center gap-3 w-full sm:w-auto shrink-0">
        {onScheduleSession && (
          <button
            data-testid="manager_pt-button-schedule-session"
            type="button"
            onClick={onScheduleSession}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-primary bg-primary-subtle px-4 py-2.5 text-sm font-bold text-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-200 motion-safe:active:scale-95 hover:bg-primary hover:text-on-primary"
          >
            <CalendarPlus size={18} strokeWidth={2} aria-hidden="true" />
            Schedule Session
          </button>
        )}
        <button
          data-testid="manager_pt-manager-pt-main-button-action"
          type="button"
          onClick={onAssign}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-200 motion-safe:active:scale-95 hover:bg-primary-hover"
        >
          <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
