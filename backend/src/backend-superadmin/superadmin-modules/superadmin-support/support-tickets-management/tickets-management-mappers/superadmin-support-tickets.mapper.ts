// RESPONSIBILITY: Maps raw PG ticket & message rows into FE-contract wire payloads (Rule 75).
// FLOW: ReadRepo -> toDomain() / toMessageWire() -> toWire() (omits null optional fields cleanly).

import {
  PlatformSupportPriority,
  PlatformSupportSenderRole,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import { SupportTicketDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';

import type {
  RawSupportTicketMessageRow,
  RawSupportTicketRow,
  SupportTicketMessageWire,
  SupportTicketWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';

function toSenderRole(raw: string): PlatformSupportSenderRole {
  const valid = Object.values(PlatformSupportSenderRole) as string[];
  return valid.includes(raw)
    ? (raw as PlatformSupportSenderRole)
    : PlatformSupportSenderRole.SYSTEM;
}

/** Pure static mapper aligning DB rows with FE SupportTicketSchema. */
export class SuperadminSupportTicketsMapper {
  /** Hydrates domain model from raw PostgreSQL join row. */
  static toDomain(row: RawSupportTicketRow): SupportTicketDomainModel {
    return new SupportTicketDomainModel(
      row.id,
      row.gym_id,
      row.gym_name,
      row.reporter_email,
      row.subject,
      row.description ?? '',
      row.status as PlatformSupportStatus,
      row.priority as PlatformSupportPriority,
      row.assignee_email,
      Array.isArray(row.attachments_json) ? row.attachments_json : [],
      row.sla_deadline_at ? new Date(row.sla_deadline_at) : null,
      row.first_response_at ? new Date(row.first_response_at) : null,
      row.resolution_time_minutes,
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  /** Serializes one child message row to FE SupportTicketMessageSchema shape. */
  static toMessageWire(row: RawSupportTicketMessageRow): SupportTicketMessageWire {
    return {
      id: row.id,
      senderId: row.sender_id ?? 'system',
      senderName: row.sender_name,
      senderRole: toSenderRole(row.sender_role),
      content: row.content,
      isInternalNote: Boolean(row.is_internal_note),
      ...(Array.isArray(row.attachments_json) && row.attachments_json.length > 0
        ? { attachments: row.attachments_json }
        : {}),
      createdAt: new Date(row.created_at).toISOString(),
    };
  }

  /** Serializes domain model to FE SupportTicketSchema omitting null optional fields. */
  static toWire(
    model: SupportTicketDomainModel,
    messages?: SupportTicketMessageWire[],
  ): SupportTicketWire {
    const updatedIso = model.updatedAt.toISOString();
    return {
      id: model.id,
      tenantId: model.gymId,
      ...(model.gymName ? { tenantName: model.gymName } : {}),
      ...(model.reporterEmail ? { reporterEmail: model.reporterEmail } : {}),
      subject: model.subject,
      description: model.description,
      status: model.status,
      priority: model.priority,
      ...(model.assigneeEmail ? { assignedTo: model.assigneeEmail } : {}),
      ...(model.attachments.length > 0 ? { attachments: model.attachments } : {}),
      ...(model.slaDeadlineAt ? { slaDeadline: model.slaDeadlineAt.toISOString() } : {}),
      ...(model.firstResponseAt ? { firstResponseAt: model.firstResponseAt.toISOString() } : {}),
      ...(model.resolutionTimeMinutes !== null
        ? { resolutionTime: model.resolutionTimeMinutes }
        : {}),
      messages: messages ?? [],
      createdAt: model.createdAt.toISOString(),
      lastUpdated: updatedIso,
      updatedAt: updatedIso,
    };
  }
}
