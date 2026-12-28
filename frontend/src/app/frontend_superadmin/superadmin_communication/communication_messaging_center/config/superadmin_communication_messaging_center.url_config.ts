/** Canonical URL contracts for the autonomous Superadmin Messaging Center sub-module. */
export const SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_ROUTES = { DESTINATION_1: "/frontend_superadmin/superadmin_communication/communication_notifications",  MAIN: '/frontend_superadmin/superadmin_communication/communication_messaging_center' } as const;

export const SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API = {
  BASE: '/api/v1/superadmin/messaging',
  MESSAGES: '/api/v1/superadmin/messaging/messages',
  TENANTS: '/api/v1/superadmin/messaging/tenants',
  /** Legacy/archival metadata retained but not called by active API methods. */
  WHATSAPP_BASE: '/api/v1/superadmin/messaging/whatsapp',
  WHATSAPP_BULK_CENTER: '/api/v1/superadmin/messaging/whatsapp/bulk-center',
  WHATSAPP_CAMPAIGNS: '/api/v1/superadmin/messaging/whatsapp/campaigns',
} as const;

