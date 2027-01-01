// RESPONSIBILITY: Pure domain models, wildcard escaping, resolution timing, and pagination meta (Rules 89, 94).
// FLOW: ReadRepo/Orchestrator -> pure domain functions (zero NestJS/DB dependencies).

import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';

import type { SupportTicketsPaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';

/** Pure domain aggregate representing one support ticket with optional loaded messages. */
export class SupportTicketDomainModel {
  constructor(
    readonly id: string,
    readonly gymId: string,
    readonly gymName: string | null,
    readonly reporterEmail: string | null,
    readonly subject: string,
    readonly description: string,
    readonly status: PlatformSupportStatus,
    readonly priority: PlatformSupportPriority,
    readonly assigneeEmail: string | null,
    readonly attachments: string[],
    readonly slaDeadlineAt: Date | null,
    readonly firstResponseAt: Date | null,
    readonly resolutionTimeMinutes: number | null,
    readonly createdAt: Date,
    readonly updatedAt: Date,
  ) {}
}

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters using ESCAPE '\\'. */
export function escapeTicketLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Computes non-negative elapsed minutes between creation and resolution timestamp. */
export function computeResolutionMinutes(createdAt: Date | string, resolvedAt: Date): number {
  const diffMs = resolvedAt.getTime() - new Date(createdAt).getTime();
  return Math.max(0, Math.round(diffMs / 60_000));
}

/** Computes strict pagination metadata with totalPages >= 1 for empty windows. */
export function buildTicketsPaginationMeta(
  total: number,
  page: number,
  limit: number,
): SupportTicketsPaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

/** True when string matches RFC-4122 UUID format (used for safe assignee lookup). */
export function isUuidString(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** Determines next ticket status after posting a reply (CLOSED stays CLOSED unless explicitly overridden). */
export function resolveNextStatusOnReply(
  currentStatus: PlatformSupportStatus,
  requestedStatus: PlatformSupportStatus | undefined,
): PlatformSupportStatus {
  if (requestedStatus) return requestedStatus;
  if (currentStatus === PlatformSupportStatus.CLOSED) return PlatformSupportStatus.CLOSED;
  return PlatformSupportStatus.IN_PROGRESS;
}

/** True when a ticket status is terminal (RESOLVED or CLOSED). */
export function isTerminalSupportStatus(status: PlatformSupportStatus): boolean {
  return status === PlatformSupportStatus.RESOLVED || status === PlatformSupportStatus.CLOSED;
}

/** Returns keys whose sanitized values actually differ from the locked ticket row. */
export function collectChangedTicketFields(
  locked: {
    subject: string;
    description: string | null;
    status: PlatformSupportStatus;
    priority: PlatformSupportPriority;
  },
  next: {
    subject?: string;
    description?: string;
    status?: PlatformSupportStatus;
    priority?: PlatformSupportPriority;
  },
): string[] {
  const changed: string[] = [];
  if (next.subject !== undefined && next.subject !== locked.subject) changed.push('subject');
  if (next.description !== undefined && next.description !== (locked.description ?? '')) changed.push('description');
  if (next.status !== undefined && next.status !== locked.status) changed.push('status');
  if (next.priority !== undefined && next.priority !== locked.priority) changed.push('priority');
  return changed;
}
