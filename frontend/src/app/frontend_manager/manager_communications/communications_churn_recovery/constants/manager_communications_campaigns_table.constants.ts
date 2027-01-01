/**
 * @description Canonical column labels and translation key mapping for churn recovery table headers.
 * @dependencies Consumed only by communications_churn_recovery table and row components.
 * @edge-case Maintains aligned column count and order between header cells, skeleton rows, and body rows.
 */
export const MANAGER_CHURN_RECOVERY_TABLE_HEADER_KEYS = [
  'COPY_CHURN_TABLE_MEMBER',
  'COPY_CHURN_TABLE_PHONE',
  'COPY_CHURN_TABLE_EXIT_DATE',
  'COPY_CHURN_TABLE_SINCE_EXIT',
  'COPY_CHURN_TABLE_REASON',
  'COPY_CHURN_TABLE_STATUS',
  'COPY_CHURN_TABLE_ACTION',
] as const;

export const MANAGER_CHURN_RECOVERY_TABLE_HEADERS = [
  'Member / Plan',
  'Phone',
  'Exit Date',
  'Since Exit',
  'Reason',
  'Status',
  'Action',
] as const;
