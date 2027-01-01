// RESPONSIBILITY: Centralized URL and API route contracts for Manager Support Tickets.
const MANAGER_SUPPORT_TICKETS_PATH_LEAF = '/frontend_manager/manager_help_support/support_tickets';
const MANAGER_SUPPORT_TICKETS_PATH_DOMAIN = '/frontend_manager/manager_help_support';
const MANAGER_SUPPORT_TICKETS_API_BASE = '/api/v1/manager/support-tickets';
const MANAGER_SUPPORT_TICKETS_API_STATS = '/api/v1/manager/support-tickets/stats';
const MANAGER_SUPPORT_TICKETS_API_REPLY = (ticketId: string) =>
  `/api/v1/manager/support-tickets/${encodeURIComponent(ticketId)}/reply`;

export const MANAGER_SUPPORT_TICKETS_ROUTES = {
  PATHS: {
    LEAF: MANAGER_SUPPORT_TICKETS_PATH_LEAF,
    DOMAIN: MANAGER_SUPPORT_TICKETS_PATH_DOMAIN,
  },
} as const;

export const MANAGER_SUPPORT_TICKETS_API = {
  TICKETS: MANAGER_SUPPORT_TICKETS_API_BASE,
  STATS: MANAGER_SUPPORT_TICKETS_API_STATS,
  REPLY: MANAGER_SUPPORT_TICKETS_API_REPLY,
} as const;
