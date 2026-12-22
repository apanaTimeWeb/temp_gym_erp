// RESPONSIBILITY: Contains domain status, priority, and filter constants for Superadmin Tickets.
import type { TicketPriority, TicketStatus } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/types/superadmin_support_tickets_management.types';

export const SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING: 'WAITING',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

export const PriorityColors: Record<TicketPriority, string> = {
  LOW: 'text-success-text bg-success-bg border-border',
  NORMAL: 'text-text-secondary bg-surface-highlight border-border',
  MEDIUM: 'text-primary-text bg-primary-subtle border-border',
  HIGH: 'text-warning-text bg-warning-bg border-border',
  URGENT: 'text-warning-text bg-warning-bg border-border',
  CRITICAL: 'text-danger-text bg-danger-bg border-border',
};

export const StatusColors: Record<TicketStatus, string> = {
  [SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.OPEN]: 'text-warning-text',
  [SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.IN_PROGRESS]: 'text-primary-text',
  [SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.WAITING]: 'text-warning-text',
  [SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.RESOLVED]: 'text-success-text',
  [SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.CLOSED]: 'text-text-secondary',
};

export const SUPERADMIN_SUPPORT_TICKETS_ALL_FILTER = 'ALL' as const;

export const SUPERADMIN_SUPPORT_TICKETS_PRIORITY_CODES = {
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
  CRITICAL: 'CRITICAL',
} as const;
