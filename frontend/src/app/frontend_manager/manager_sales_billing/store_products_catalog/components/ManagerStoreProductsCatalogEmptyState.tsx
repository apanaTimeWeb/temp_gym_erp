// RESPONSIBILITY: Renders the Store Products Catalog empty/search-no-results state with optional filter reset action; it does not own product filtering.
import { PackageSearch } from 'lucide-react';

interface ManagerStoreProductsCatalogEmptyStateProps {
  message: string;
  clearLabel?: string;
  onClearFilters?: () => void;
}

export default function ManagerStoreProductsCatalogEmptyState({
  message,
  clearLabel,
  onClearFilters,
}: ManagerStoreProductsCatalogEmptyStateProps) {
  return (
    <div
      data-testid="manager_store-store-managerstoreproductgrid-empty-state"
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-dashed border-border bg-card p-8 text-center space-y-3"
    >
      <PackageSearch size={24} strokeWidth={2} className="mx-auto text-text-secondary" aria-hidden="true" />
      <p className="text-sm font-medium text-text-secondary">{message}</p>
      {onClearFilters && clearLabel && (
        <button
          type="button"
          data-testid="manager_store-store-managerstoreproductgrid-clear-filters"
          onClick={onClearFilters}
          className="min-h-11 rounded-xl border border-border bg-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-primary-subtle hover:text-primary-text cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {clearLabel}
        </button>
      )}
    </div>
  );
}
