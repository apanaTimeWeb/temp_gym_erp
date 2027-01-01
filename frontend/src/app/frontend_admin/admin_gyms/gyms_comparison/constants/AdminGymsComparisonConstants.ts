// RESPONSIBILITY: Canonical feature-owned static constants for gyms_comparison.
// DATA FLOW: Comparison hooks/components -> static options, thresholds, and semantic styles.

import type { ComparisonMetricFilter } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export const COMPARISON_MIN_SELECTED_BRANCHES = 2 as const;
export const DEFAULT_COMPARISON_CURRENCY_CODE = 'INR' as const;
export const DEFAULT_PROFIT_MARGIN_HIGH_THRESHOLD = 50 as const;

export const COMPARISON_METRIC_FILTER = {
  ALL: 'all',
  FINANCIAL: 'financial',
  OPERATIONS: 'operations',
} as const satisfies Record<string, ComparisonMetricFilter>;

export const COMPARISON_METRIC_FILTER_OPTIONS: ReadonlyArray<{
  value: ComparisonMetricFilter;
  labelKey: string;
}> = [
  { value: 'all', labelKey: 'admin_gyms_comparison.filter_all' },
  { value: 'financial', labelKey: 'admin_gyms_comparison.filter_financial' },
  { value: 'operations', labelKey: 'admin_gyms_comparison.filter_operations' },
];

export const COMPARISON_STATUS_STYLES: Readonly<Record<'active' | 'inactive', string>> = {
  active: 'bg-success-bg text-success-text',
  inactive: 'bg-danger-bg text-danger-text',
};
