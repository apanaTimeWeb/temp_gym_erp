// RESPONSIBILITY: Declares local durable event name constants for notifications-inbox (Rule 50).
// FLOW: notifications-inbox-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager notifications-inbox. */
export const MANAGER_NOTIFS_INBOX_EVENTS = {
  READ: 'COMM.NOTIFICATION.READ',
  READ_ALL: 'COMM.NOTIFICATION.READ_ALL',
  DELETED: 'COMM.NOTIFICATION.DELETED',
} as const;

export type ManagerNotifsInboxEventName =
  (typeof MANAGER_NOTIFS_INBOX_EVENTS)[keyof typeof MANAGER_NOTIFS_INBOX_EVENTS];
