// RESPONSIBILITY: Internal staff owner lookup, FIFO allocation plan, and outbox/audit input types for finance-staff-dues-management.
// FLOW: Domain/Repos -> Orchestrator.

import type { StaffDueStatus } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

export interface DueStaffOwnerRow {
  readonly id: string;
  readonly primary_branch_id: string;
  readonly full_name: string;
}

export interface LockedOpenDueRow {
  readonly id: string;
  readonly branchId: string;
  readonly dueMinor: number;
  readonly settledMinor: number;
}

export interface DueAllocationItem {
  readonly dueId: string;
  readonly branchId: string;
  readonly appliedMinor: number;
  readonly newSettledMinor: number;
  readonly newStatus: StaffDueStatus;
}

export interface DueAuditEventInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}
