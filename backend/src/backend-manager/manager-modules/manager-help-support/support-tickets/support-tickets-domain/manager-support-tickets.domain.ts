// RESPONSIBILITY: Pure framework-free domain model and ticket number/message helpers for support-tickets (Rule 89).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import { randomBytes } from 'node:crypto';

import {
  BranchSupportStatus,
  type BranchSupportPriority,
  type SupportTicketMessageRecord,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

/** Pure domain model decoupled from ORM entity decorators (Rule 89). */
export interface SupportTicketDomainModel {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly ticketNumber: string;
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly priority: BranchSupportPriority;
  readonly status: BranchSupportStatus;
  readonly messages: SupportTicketMessageRecord[];
  readonly createdById: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly resolvedAt: Date | null;
}

/** Generates a human-readable unique ticket reference code (`TICK-XXXXXXXX`). */
export function generateSupportTicketNumber(): string {
  return `TICK-${randomBytes(4).toString('hex').toUpperCase()}`;
}

/** Returns true when a support ticket is permanently CLOSED to replies and edits. */
export function isSupportTicketClosed(status: BranchSupportStatus): boolean {
  return status === BranchSupportStatus.CLOSED;
}

/** Returns true when transitioning to a terminal resolution state that stamps resolvedAt. */
export function isResolvingSupportStatus(status: BranchSupportStatus): boolean {
  return status === BranchSupportStatus.RESOLVED || status === BranchSupportStatus.CLOSED;
}
