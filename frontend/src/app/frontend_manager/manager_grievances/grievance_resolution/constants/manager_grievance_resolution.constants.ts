/**
 * @description Provides the ManagerGrievanceResolutionConstants implementation for the grievance module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MANAGER_GRIEVANCE_RESOLUTION_SEARCH_QUERY_PARAM = 'search' as const;

export const GRIEVANCE_CATEGORIES = [
  { value: 'HYGIENE', label: 'Hygiene / Cleanliness', labelKey: 'COPY_CATEGORY_HYGIENE' },
  { value: 'STAFF_BEHAVIOUR', label: 'Staff Behaviour', labelKey: 'COPY_CATEGORY_STAFF_BEHAVIOUR' },
  { value: 'EQUIPMENT', label: 'Equipment Issue', labelKey: 'COPY_CATEGORY_EQUIPMENT' },
  { value: 'OTHER', label: 'Other', labelKey: 'COPY_CATEGORY_OTHER' },
] as const;

export const GRIEVANCE_CATEGORY_LABEL_KEYS = {
  HYGIENE: 'COPY_CATEGORY_HYGIENE',
  STAFF_BEHAVIOUR: 'COPY_CATEGORY_STAFF_BEHAVIOUR',
  EQUIPMENT: 'COPY_CATEGORY_EQUIPMENT',
  OTHER: 'COPY_CATEGORY_OTHER',
} as const;

export const GRIEVANCE_STATUS_FILTER_OPTIONS = [
  { value: 'ALL', labelKey: 'COPY_STATUS_ALL' },
  { value: 'OPEN', labelKey: 'COPY_STATUS_OPEN' },
  { value: 'RESOLVING', labelKey: 'COPY_STATUS_RESOLVING' },
  { value: 'INVESTIGATING', labelKey: 'COPY_STATUS_INVESTIGATING' },
  { value: 'RESOLVED', labelKey: 'COPY_STATUS_RESOLVED' },
  { value: 'CLOSED', labelKey: 'COPY_STATUS_CLOSED' },
] as const;

export const GRIEVANCE_DATE_FILTER_OPTIONS = [
  { value: 'all', labelKey: 'COPY_DATE_ALL_TIME' },
  { value: 'this_month', labelKey: 'COPY_DATE_THIS_MONTH' },
  { value: 'last_month', labelKey: 'COPY_DATE_LAST_MONTH' },
  { value: 'this_year', labelKey: 'COPY_DATE_THIS_YEAR' },
] as const;


export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_CLOSED = 'CLOSED' as const;

export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES = {
  OPEN: 'OPEN',
  RESOLVING: 'RESOLVING',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVING = 'RESOLVING' as const;

export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_INVESTIGATING = 'INVESTIGATING' as const;

export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVED = 'RESOLVED' as const;

export const MANAGER_GRIEVANCE_RESOLUTION_STATUS_OPTION_VALUES = [
  'OPEN',
  'RESOLVING',
  'INVESTIGATING',
  'RESOLVED',
  'CLOSED',
] as const;

export const GRIEVANCE_TERMINAL_STATUSES: readonly string[] = [
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_RESOLVED,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_CLOSED,
] as const;

export const MANAGER_GRIEVANCE_RESOLUTION_CATEGORY_VALUES = ['HYGIENE', 'STAFF_BEHAVIOUR', 'EQUIPMENT', 'OTHER'] as const;
