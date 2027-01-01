// RESPONSIBILITY: Static constants, categories, priorities and style maps for Manager Support Tickets.

export const TICKET_CATEGORIES = [
  'Technical Issue',
  'Billing & Subscription',
  'Equipment & Maintenance',
  'Staff & HR Policy',
  'General Inquiry',
  'Feature Request',
] as const;

export type TicketCategory = typeof TICKET_CATEGORIES[number];

export const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TicketPriority = typeof TICKET_PRIORITIES[number];

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export type TicketStatus = typeof TICKET_STATUSES[number];

export const TICKET_FILTER_ALL = 'ALL' as const;
export const SUPPORT_HOTLINE_HREF = 'tel:+919876500000' as const;

export const TICKET_CATEGORY_LABEL_KEYS: Record<TicketCategory, string> = {
  'Technical Issue': 'CATEGORY_TECHNICAL',
  'Billing & Subscription': 'CATEGORY_BILLING',
  'Equipment & Maintenance': 'CATEGORY_HARDWARE',
  'Staff & HR Policy': 'CATEGORY_STAFF_HR',
  'General Inquiry': 'CATEGORY_GENERAL',
  'Feature Request': 'CATEGORY_FEATURE_REQUEST',
};

export const TICKET_PRIORITY_LABEL_KEYS: Record<TicketPriority, string> = {
  LOW: 'PRIORITY_LOW',
  MEDIUM: 'PRIORITY_MEDIUM',
  HIGH: 'PRIORITY_HIGH',
  URGENT: 'PRIORITY_CRITICAL',
};

export const TICKET_STATUS_LABEL_KEYS: Record<TicketStatus, string> = {
  OPEN: 'STATUS_OPEN',
  IN_PROGRESS: 'STATUS_IN_PROGRESS',
  RESOLVED: 'STATUS_RESOLVED',
  CLOSED: 'STATUS_CLOSED',
};

export const TICKET_PRIORITY_STYLES: Record<TicketPriority, { bg: string; text: string }> = {
  LOW: { bg: 'bg-input', text: 'text-text-secondary' },
  MEDIUM: { bg: 'bg-info-bg', text: 'text-info-text' },
  HIGH: { bg: 'bg-warning-bg', text: 'text-warning-text' },
  URGENT: { bg: 'bg-danger-bg', text: 'text-danger-text' },
};

export const TICKET_STATUS_STYLES: Record<TicketStatus, { bg: string; text: string }> = {
  OPEN: { bg: 'bg-primary-subtle', text: 'text-primary-text' },
  IN_PROGRESS: { bg: 'bg-warning-bg', text: 'text-warning-text' },
  RESOLVED: { bg: 'bg-success-bg', text: 'text-success-text' },
  CLOSED: { bg: 'bg-input', text: 'text-text-secondary' },
};

export const TICKET_STATUS_FILTER_OPTIONS = [
  { value: TICKET_FILTER_ALL, labelKey: 'STATUS_ALL' },
  { value: 'OPEN', labelKey: 'STATUS_OPEN' },
  { value: 'IN_PROGRESS', labelKey: 'STATUS_IN_PROGRESS' },
  { value: 'RESOLVED', labelKey: 'STATUS_RESOLVED' },
  { value: 'CLOSED', labelKey: 'STATUS_CLOSED' },
] as const;

export const TICKET_TABLE_HEADER_KEYS = [
  'TABLE_HEADER_TICKET_SUBJECT',
  'TABLE_HEADER_CATEGORY',
  'TABLE_HEADER_PRIORITY',
  'TABLE_HEADER_STATUS',
  'TABLE_HEADER_MESSAGES',
  'TABLE_HEADER_LAST_UPDATED',
  'TABLE_HEADER_ACTION',
] as const;
