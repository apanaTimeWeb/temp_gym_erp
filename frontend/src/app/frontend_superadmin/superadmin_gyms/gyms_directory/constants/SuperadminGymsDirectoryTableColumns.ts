// RESPONSIBILITY: Column visibility options for the gyms table, keyed by translation label.

export type ColumnKey =
  | 'owner'
  | 'plan'
  | 'status'
  | 'members'
  | 'mrr'
  | 'expiry'
  | 'planActivatedAt'
  | 'lastStatusChange'
  | 'separateSubscription'
  | 'separateAccess';

export const TOGGLEABLE_COLUMNS: Array<{ key: ColumnKey; labelKey: string }> = [
  { key: 'owner', labelKey: 'ui.column_owner' },
  { key: 'plan', labelKey: 'ui.column_plan' },
  { key: 'status', labelKey: 'ui.column_status' },
  { key: 'members', labelKey: 'ui.column_members' },
  { key: 'mrr', labelKey: 'ui.column_mrr' },
  { key: 'expiry', labelKey: 'ui.column_expiry' },
  { key: 'planActivatedAt', labelKey: 'ui.column_plan_activated_at' },
  { key: 'lastStatusChange', labelKey: 'ui.column_last_status_change' },
  { key: 'separateSubscription', labelKey: 'ui.column_subscription_separate' },
  { key: 'separateAccess', labelKey: 'ui.column_access_separate' },
];

export const DEFAULT_VISIBLE_COLUMNS: Record<ColumnKey, boolean> = {
  owner: true,
  plan: true,
  status: true,
  members: true,
  mrr: true,
  expiry: true,
  planActivatedAt: false,
  lastStatusChange: false,
  separateSubscription: false,
  separateAccess: false,
};

/** Versioned UI preference key; holds only column visibility booleans, never business data. */
export const STORAGE_KEY = 'superadmin_gyms_directory_columns_v3';

export function getInitialColumnVisibility(): Record<ColumnKey, boolean> {
  if (typeof window === 'undefined') return DEFAULT_VISIBLE_COLUMNS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_VISIBLE_COLUMNS, ...JSON.parse(raw) };
  } catch {
    // A blocked or full storage keeps the default visibility.
  }
  return DEFAULT_VISIBLE_COLUMNS;
}

export function saveColumnVisibility(columns: Record<ColumnKey, boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(columns));
  } catch {
    // Ignore unavailable storage in restricted browser contexts.
  }
}
