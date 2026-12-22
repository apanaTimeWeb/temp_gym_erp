// RESPONSIBILITY: Presents the trainer-schedule empty-state layout using caller-provided copy and optional action content; it does not load schedule data or decide availability.
import type { ReactNode } from 'react';

type ManagerLocalEmptyStateProps = { dataTestId?: string; icon?: ReactNode; title: string; subtitle?: string; clearLabel?: string; onClear?: () => void };
export default function ManagerTrainerScheduleLocalEmptyState({ dataTestId, icon, title, subtitle, clearLabel, onClear }: ManagerLocalEmptyStateProps) {
  return (
    <div data-testid={dataTestId} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 py-8 text-center">
      <div className="mb-1 text-text-secondary" aria-hidden="true">{icon}</div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      {subtitle ? <p className="max-w-md text-sm text-text-secondary">{subtitle}</p> : null}
      {onClear && clearLabel ? (
        <button
          type="button"
          data-testid="manager_schedule-schedule-empty-clear-filters"
          onClick={onClear}
          className="mt-2 min-h-11 rounded-xl border border-border bg-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-primary-subtle hover:text-primary-text cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {clearLabel}
        </button>
      ) : null}
    </div>
  );
}
