/**
 * Canonical module-owned URL configuration.
 * Each route/endpoint group has a descriptive, module-prefixed export.
 * Cross-leaf imports are forbidden, including sibling URL-config imports. Role navigation owns its separate public destination registry and duplicates only verified navigation href values; feature route/API contracts remain leaf-local.
 */

export const SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_support/support_tickets_management',
  GYMS: '/frontend_superadmin/superadmin_gyms',
  GYM_DETAIL: (tenantId: string) => `/frontend_superadmin/superadmin_gyms/gyms_detail/${encodeURIComponent(tenantId)}`,
} as const;

export const SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_API = {
  BASE: '/api/v1/superadmin/tickets',
  DETAIL: (id: string) => `/api/v1/superadmin/tickets/${encodeURIComponent(id)}`,
  REPLY: (id: string) => `/api/v1/superadmin/tickets/${encodeURIComponent(id)}/reply`,
  CLOSE: (id: string) => `/api/v1/superadmin/tickets/${encodeURIComponent(id)}/close`,
  ASSIGN: (id: string) => `/api/v1/superadmin/tickets/${encodeURIComponent(id)}/assign`,
} as const;
