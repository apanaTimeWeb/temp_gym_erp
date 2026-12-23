// RESPONSIBILITY: Defines authoritative PostgreSQL enum values for platform_notifications (Rule 95).
// FLOW: PlatformNotificationEntity & DTOs -> PlatformNotificationType -> plat_notif_type_enum.

/** Notification severity classification matching FE SuperadminCommunicationNotificationSchema. */
export enum PlatformNotificationType {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}
