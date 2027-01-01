// RESPONSIBILITY: Renders the Store Orders no-records state; it does not own order fetching or pagination.
export default function ManagerStoreOrderManagementEmptyState({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div data-testid="manager_store-store-managerstoreordertable-empty-state" role="status" aria-live="polite" className="flex flex-col items-center gap-3 text-center py-10 text-text-secondary">
      <span>{message}</span>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} data-testid="manager_store-empty-clear-filters" className="min-h-11 px-4 py-2 rounded-lg border border-border-input bg-input text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
