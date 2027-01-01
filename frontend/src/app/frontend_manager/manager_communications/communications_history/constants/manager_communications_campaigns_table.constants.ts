/**
 * @description Provides canonical table header keys and labels for the communications history module.
 * @dependencies Consumed only by communications_history table and tests.
 * @edge-case Maintains aligned column count between headers, cells, and colSpan.
 */
export const MANAGER_COMMUNICATION_HISTORY_HEADER_KEYS = [
  'COPY_HISTORY_COL_CAMPAIGN',
  'COPY_HISTORY_COL_CHANNEL',
  'COPY_HISTORY_COL_SEGMENT',
  'COPY_HISTORY_COL_RECIPIENTS',
  'COPY_HISTORY_COL_SENT',
  'COPY_HISTORY_COL_STATUS',
  'COPY_HISTORY_COL_DATE',
] as const;

export const MANAGER_COMMUNICATION_HISTORY_HEADERS = ['Campaign', 'Channel', 'Segment', 'Recipients', 'Sent', 'Status', 'Date'] as const;
export const MANAGER_CHURN_RECOVERY_TABLE_HEADERS = ['Member / Plan', 'Phone', 'Exit Date', 'Since Exit', 'Reason', 'Status', 'Action'] as const;
