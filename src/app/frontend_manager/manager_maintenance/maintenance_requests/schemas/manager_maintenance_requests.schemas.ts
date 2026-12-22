// RESPONSIBILITY: Owns all Maintenance Zod runtime validation schemas and localized form schema builders.
import { z } from 'zod';

import { MANAGER_MAINTENANCE_REQUESTS_STATUS_OPTION_VALUES, MANAGER_MAINTENANCE_REQUESTS_PRIORITY_VALUES } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/constants/manager_maintenance_requests.constants';

export interface MaintenanceTicketValidationMessages {
  readonly titleRequired: string;
  readonly equipmentRequired: string;
  readonly invalidCost: string;
}

const DEFAULT_VALIDATION_MESSAGES: MaintenanceTicketValidationMessages = {
  titleRequired: 'Title is required',
  equipmentRequired: 'Equipment is required',
  invalidCost: 'Estimated cost must be a valid non-negative amount',
};

/**
 * @description Validates ISO 8601 date (`YYYY-MM-DD`) or full ISO date-time strings without accepting calendar rollover dates.
 * @dependencies Uses `zod`.
 * @edge-case Rejects malformed strings and dates such as `2026-02-31`.
 */
const isoDateOrDateTime = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) return false;
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value.slice(0, 10);
}, 'Invalid ISO date or date-time');

export const MaintenanceStatusSchema = z.enum(MANAGER_MAINTENANCE_REQUESTS_STATUS_OPTION_VALUES);
export const MaintenancePrioritySchema = z.enum(MANAGER_MAINTENANCE_REQUESTS_PRIORITY_VALUES);

export const MaintenanceTicketSchema = z.object({
  id: z.string(),
  title: z.string(),
  equipment: z.string(),
  status: MaintenanceStatusSchema,
  priority: MaintenancePrioritySchema,
  assignedVendor: z.string().optional(),
  estimatedCost: z.number().int().nonnegative().optional(),
  reportedAt: isoDateOrDateTime,
  resolvedAt: isoDateOrDateTime.optional(),
});

/**
 * @description Builds a localized Zod schema for the maintenance issue create form.
 * @dependencies Uses `MaintenancePrioritySchema`.
 * @edge-case Preserves exact DTO length bounds (`title <= 160`, `equipment <= 120`, `assignedVendor <= 120`) and rejects `NaN`/negative costs.
 */
export function buildCreateMaintenanceTicketSchema(
  messages: MaintenanceTicketValidationMessages = DEFAULT_VALIDATION_MESSAGES,
) {
  return z.object({
    title: z.string().trim().min(1, messages.titleRequired).max(160),
    equipment: z.string().trim().min(1, messages.equipmentRequired).max(120),
    priority: MaintenancePrioritySchema,
    assignedVendor: z.string().trim().max(120).optional(),
    estimatedCost: z.number({ message: messages.invalidCost }).finite(messages.invalidCost).nonnegative(messages.invalidCost).optional(),
  });
}

export const CreateMaintenanceTicketSchema = buildCreateMaintenanceTicketSchema();

export const CreateMaintenanceTicketRequestSchema = z.object({
  title: z.string().min(1),
  equipment: z.string().min(1),
  priority: MaintenancePrioritySchema,
  assignedVendor: z.string().optional(),
  estimatedCost: z.number().int().nonnegative().optional(),
});
