// RESPONSIBILITY: Defines constants, limits, allowlists, cache config, error codes, and messages for maintenance-requests (Rules 5, 46, 95, 109).
// FLOW: maintenance-requests DTOs, services, repos, and exceptions -> single source of module constants.

import { MaintenanceStatus } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

/** Filter option accepting ALL alongside persisted MaintenanceStatus labels. */
export enum MaintenanceStatusFilter {
  ALL = 'ALL',
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

/** Filter option accepting ALL alongside persisted MaintenancePriority labels. */
export enum MaintenancePriorityFilter {
  ALL = 'ALL',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/** Statuses eligible for transition to RESOLVED via POST /:id/resolve. */
export const RESOLVABLE_MAINTENANCE_STATUSES: readonly MaintenanceStatus[] = [
  MaintenanceStatus.OPEN,
  MaintenanceStatus.IN_PROGRESS,
] as const;

/** Statuses considered terminal for update/resolve conflict guards. */
export const TERMINAL_MAINTENANCE_STATUSES: readonly MaintenanceStatus[] = [
  MaintenanceStatus.RESOLVED,
  MaintenanceStatus.COMPLETED,
  MaintenanceStatus.CANCELLED,
] as const;

/** Strict allowlist mapping API sortBy keys to SQL column expressions. */
export const MAINTENANCE_SORT_COLUMN_MAP: Record<string, string> = {
  reportedAt: 'm."created_at"',
  createdAt: 'm."created_at"',
  updatedAt: 'm."updated_at"',
  equipment: 'm."equipment_name"',
  priority: 'm."priority"',
  status: 'm."status"',
  estimatedCostMinor: 'm."estimated_cost_minor"',
  resolvedAt: 'm."resolved_at"',
};

/** Input bounds mirroring frontend Zod schemas 1:1. */
export const MAINTENANCE_LIMITS = {
  MIN_TEXT_LENGTH: 1,
  MAX_TITLE_LENGTH: 160,
  MAX_EQUIPMENT_LENGTH: 120,
  MAX_VENDOR_LENGTH: 120,
  MAX_SEARCH_LENGTH: 120,
  MAX_COST_MINOR: 999_999_999_999,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

/** Shared validation regex patterns. */
export const MAINTENANCE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

/** Redis cache namespace & TTL settings. */
export const MAINTENANCE_CACHE_CONFIG = {
  NAMESPACE: 'manager-maintenance-requests',
  STATS_PREFIX: 'stats',
  STATS_VERSION_KEY: 'stats:ver',
  TTL_SECONDS: 45,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const MAINTENANCE_AUDIT_ENTITY = 'maintenance_request';

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const MAINTENANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'MAINTENANCE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'MAINTENANCE.TICKET.INVALID_ID',
  EMPTY_UPDATE: 'MAINTENANCE.TICKET.EMPTY_UPDATE',
  INVALID_DATE_RANGE: 'MAINTENANCE.FILTER.INVALID_DATE_RANGE',
  COST_MISMATCH: 'MAINTENANCE.TICKET.COST_MISMATCH',
  NOT_FOUND: 'MAINTENANCE.TICKET.NOT_FOUND',
  ALREADY_RESOLVED: 'MAINTENANCE.TICKET.ALREADY_RESOLVED',
  INVALID_STATUS_TRANSITION: 'MAINTENANCE.TICKET.INVALID_STATUS_TRANSITION',
  QUERY_FAILED: 'MAINTENANCE.TICKET.QUERY_FAILED',
  MUTATION_FAILED: 'MAINTENANCE.TICKET.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const MAINTENANCE_MESSAGES = {
  CREATED: 'Maintenance ticket logged successfully.',
  UPDATED: 'Maintenance ticket updated successfully.',
  RESOLVED: 'Maintenance ticket marked as resolved.',
  DELETED: 'Maintenance ticket deleted successfully.',
} as const;
