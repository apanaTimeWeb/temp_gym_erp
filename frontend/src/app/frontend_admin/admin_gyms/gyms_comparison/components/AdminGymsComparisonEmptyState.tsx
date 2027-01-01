"use client";
// RESPONSIBILITY: Renders the feature-owned empty state when no comparison branches are available.
// DATA FLOW: gyms_comparison loading/query state -> AdminGymsComparisonEmptyState -> retry action.

import { useTranslations } from 'next-intl';
import { BarChart3, RefreshCw } from 'lucide-react';

export interface AdminGymsComparisonEmptyStateProps {
  onRetry: () => void;
}

export function AdminGymsComparisonEmptyState({ onRetry }: AdminGymsComparisonEmptyStateProps) {
  const t = useTranslations();

  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center shadow-card"
      data-testid="admin_gyms_comparison-empty-state"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-subtle text-primary">
        <BarChart3 size={20} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-text-primary">
        {t('admin_gyms_comparison.empty_state')}
      </h2>
      <p className="mt-1 max-w-md text-sm text-secondary">
        {t('admin_gyms_comparison.select_branches')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
        data-testid="admin_gyms_comparison-empty-retry"
      >
        <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
        <span>{t('admin_gyms_comparison.empty_retry')}</span>
      </button>
    </div>
  );
}
