// RESPONSIBILITY: Presents the inquiries pipeline's zero-result state without owning filtering or inquiry actions.
'use client';
import { MessageSquare, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** @description Accessible empty state for an empty or filtered inquiries pipeline. */
export default function ManagerInquiriesPipelineEmptyState({ hasFilters, onClearFilters }: { hasFilters: boolean; onClearFilters?: () => void }) {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  return (
    <div data-testid="manager_inquiries-pipeline-empty-state" role="status" aria-live="polite" className="py-12 px-4 flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-full bg-input text-text-secondary flex items-center justify-center mb-3">
        <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm text-text-secondary">
        {hasFilters ? t('COPY_NO_INQUIRIES_MATCH_FILTER') : t('COPY_NO_INQUIRIES_YET_ADD_FIRST_INQUIRY')}
      </p>
      {hasFilters && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          data-testid="manager_inquiries-empty-clear-filters"
          className="mt-4 min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_CLEAR_FILTERS')}</span>
        </button>
      )}
    </div>
  );
}
