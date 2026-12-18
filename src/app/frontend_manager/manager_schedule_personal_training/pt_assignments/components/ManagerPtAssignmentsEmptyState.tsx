// RESPONSIBILITY: Renders ManagerPtAssignmentsEmptyState's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { FileWarning } from 'lucide-react';
import { useTranslations } from 'next-intl';
/** @description Renders the empty state for active PT assignments. @dependencies Local dependencies are owned by this feature module (0 documented module/import dependencies).. @edge-case Preserves empty state. */
export default function ManagerPtAssignmentsEmptyState({
  hasSearch,
  onClearSearch,
}: {
  hasSearch?: boolean;
  onClearSearch?: () => void;
}) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  return (
    <div data-testid="manager_pt-assignments-empty-state" className="flex flex-col items-center gap-2 py-10 text-center">
      <FileWarning size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      <p className="text-sm font-semibold text-text-primary">{t('COPY_NO_ACTIVE_ASSIGNMENTS')}</p>
      <p className="text-xs text-text-secondary">{t('COPY_ASSIGN_TRAINER_MEMBER_START_TRACKING_SESSIONS')}</p>
      {hasSearch && onClearSearch && (
        <button
          type="button"
          data-testid="manager_pt-assignments-clear-search"
          onClick={onClearSearch}
          className="mt-2 min-h-11 rounded-xl border border-border bg-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-primary-subtle hover:text-primary-text cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_CLEAR_SEARCH')}
        </button>
      )}
    </div>
  );
}
