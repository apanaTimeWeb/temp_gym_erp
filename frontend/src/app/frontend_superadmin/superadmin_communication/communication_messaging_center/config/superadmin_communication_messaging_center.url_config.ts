/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeSuperadminMessagingPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

/** Canonical URL contracts for the autonomous Superadmin Messaging Center sub-module. */
export const SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_ROUTES = { DESTINATION_1: "/frontend_superadmin/superadmin_communication/communication_notifications",  MAIN: '/frontend_superadmin/superadmin_communication/communication_messaging_center' } as const;

export const SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_API = {
  BASE: '/api/v1/superadmin/messaging',
  MESSAGES: '/api/v1/superadmin/messaging/messages',
  TENANTS: '/api/v1/superadmin/messaging/tenants',
  PUBLIC_BOOKINGS: '/api/v1/superadmin/messaging/public-bookings',
  PUBLIC_BOOKING_BY_ID: (id: string) => `/api/v1/superadmin/messaging/public-bookings/${encodeSuperadminMessagingPathSegment(id)}`,
  PUBLIC_CONTACTS: '/api/v1/superadmin/messaging/public-contacts',
  PUBLIC_CONTACT_BY_ID: (id: string) => `/api/v1/superadmin/messaging/public-contacts/${encodeSuperadminMessagingPathSegment(id)}`,
  /** Legacy/archival metadata retained but not called by active API methods. */
  WHATSAPP_BASE: '/api/v1/superadmin/messaging/whatsapp',
  WHATSAPP_BULK_CENTER: '/api/v1/superadmin/messaging/whatsapp/bulk-center',
  WHATSAPP_CAMPAIGNS: '/api/v1/superadmin/messaging/whatsapp/campaigns',
} as const;

