// RESPONSIBILITY: Declares static maintenance priority/status enum constants and default form values for the maintenance_requests leaf.
/**
 * @description Provides the ManagerMaintenanceRequestsConstants implementation for the maintenance module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MAINTENANCE_PRIORITIES = [
  { value: 'LOW', label: 'Low', labelKey: 'PRIORITY_LOW' },
  { value: 'MEDIUM', label: 'Medium', labelKey: 'PRIORITY_MEDIUM' },
  { value: 'HIGH', label: 'High', labelKey: 'PRIORITY_HIGH' },
  { value: 'CRITICAL', label: 'Critical', labelKey: 'PRIORITY_CRITICAL' },
] as const;
export const MANAGER_MAINTENANCE_REQUESTS_DEFAULT_PRIORITY = MAINTENANCE_PRIORITIES[1].value;

export const MANAGER_MAINTENANCE_REQUESTS_RESOLVED_STATUS = 'RESOLVED' as const;

export const MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export const MANAGER_MAINTENANCE_REQUESTS_STATUS_OPTION_VALUES = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'COMPLETED',
  'CANCELLED',
] as const;

export const MAINTENANCE_TERMINAL_STATUSES: readonly string[] = [
  MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.RESOLVED,
  MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.COMPLETED,
  MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.CANCELLED,
] as const;

export const MANAGER_MAINTENANCE_REQUESTS_PRIORITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
