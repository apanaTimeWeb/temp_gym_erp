// RESPONSIBILITY: Enum declarations owned by support-tickets-management (Rule 95).
// FLOW: Entities/Domain/DTO/Repositories -> shared ticket priority, status, and sender-role enums.

/** Priority tiers aligned with DB plat_tkt_priority_enum and FE TicketPrioritySchema. */
export enum PlatformSupportPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
  CRITICAL = 'CRITICAL',
}

/** Workflow statuses aligned with DB plat_tkt_status_enum and FE TicketStatusSchema. */
export enum PlatformSupportStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING = 'WAITING',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Allowed sender role values constrained by CHK_plat_tkt_msgs_sender_role. */
export enum PlatformSupportSenderRole {
  TENANT = 'TENANT',
  SUPERADMIN = 'SUPERADMIN',
  SYSTEM = 'SYSTEM',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
}
