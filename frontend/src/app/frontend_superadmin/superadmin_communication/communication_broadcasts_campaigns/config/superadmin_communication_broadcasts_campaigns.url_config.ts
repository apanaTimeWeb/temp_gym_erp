/**
 * Canonical module-owned URL configuration.
 * Each route/endpoint group has a descriptive, module-prefixed export.
 * Cross-leaf imports are forbidden, including sibling URL-config imports. Role navigation owns its separate public destination registry and duplicates only verified navigation href values; feature route/API contracts remain leaf-local.
 */

export const SUPERADMIN_COMMUNICATION_BROADCASTS_CAMPAIGNS_ROUTES = { MAIN: "/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns" } as const;

export const SUPERADMIN_COMMUNICATION_BROADCASTS_CAMPAIGNS_API = {
  BASE: '/api/v1/superadmin/broadcasts',
  TENANTS: '/api/v1/superadmin/broadcasts/tenants',
  DETAIL: (id: string) => `/api/v1/superadmin/broadcasts/${encodeURIComponent(id)}`,
  DETAIL_PATTERN: '/api/v1/superadmin/broadcasts/:id',
  RECIPIENT_COUNT: '/api/v1/superadmin/broadcasts/recipient-count',
  DELIVER_TO_RECIPIENT: (broadcastId: string, recipientId: string) => `/api/v1/superadmin/broadcasts/${encodeURIComponent(broadcastId)}/deliveries/${encodeURIComponent(recipientId)}`,
  DELIVER_TO_RECIPIENT_PATTERN: '/api/v1/superadmin/broadcasts/:id/deliveries/:recipientId',
} as const;


