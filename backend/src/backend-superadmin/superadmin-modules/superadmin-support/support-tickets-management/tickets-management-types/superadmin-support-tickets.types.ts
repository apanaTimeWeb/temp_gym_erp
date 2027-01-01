// RESPONSIBILITY: TypeScript wire, raw SQL, pagination, and idempotency types for support-tickets-management (Rule 67).
// FLOW: ReadRepo/WriteRepo -> Domain -> Mapper -> Controllers.

import type {
  PlatformSupportPriority,
  PlatformSupportSenderRole,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';

/** Conversation message wire shape matching FE SupportTicketMessageSchema. */
export interface SupportTicketMessageWire {
  readonly id: string;
  readonly senderId: string;
  readonly senderName: string;
  readonly senderRole: PlatformSupportSenderRole;
  readonly content: string;
  readonly isInternalNote: boolean;
  readonly attachments?: string[];
  readonly createdAt: string;
}

/** Ticket wire shape matching FE SupportTicketSchema. */
export interface SupportTicketWire {
  readonly id: string;
  readonly tenantId: string;
  readonly tenantName?: string;
  readonly reporterEmail?: string;
  readonly subject: string;
  readonly description: string;
  readonly status: PlatformSupportStatus;
  readonly priority: PlatformSupportPriority;
  readonly assignedTo?: string;
  readonly attachments?: string[];
  readonly slaDeadline?: string;
  readonly firstResponseAt?: string;
  readonly resolutionTime?: number;
  readonly messages?: SupportTicketMessageWire[];
  readonly createdAt: string;
  readonly lastUpdated: string;
  readonly updatedAt: string;
}

/** Pagination meta aligned with FE ApiResponse<T>.meta. */
export interface SupportTicketsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

/** Raw SQL row joining platform_support_tickets + read-only platform_gyms + users. */
export interface RawSupportTicketRow {
  readonly id: string;
  readonly gym_id: string;
  readonly gym_name: string | null;
  readonly reporter_email: string | null;
  readonly subject: string;
  readonly description: string | null;
  readonly status: string;
  readonly priority: string;
  readonly assignee_email: string | null;
  readonly attachments_json: string[] | null;
  readonly sla_deadline_at: Date | string | null;
  readonly first_response_at: Date | string | null;
  readonly resolution_time_minutes: number | null;
  readonly resolved_at: Date | string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

/** Raw SQL row for child platform_support_ticket_messages. */
export interface RawSupportTicketMessageRow {
  readonly id: string;
  readonly ticket_id: string;
  readonly sender_id: string | null;
  readonly sender_name: string;
  readonly sender_role: string;
  readonly content: string;
  readonly is_internal_note: boolean;
  readonly attachments_json: string[] | null;
  readonly created_at: Date | string;
}

/** Durable idempotent command result envelope. */
export interface IdempotentSupportTicketResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
