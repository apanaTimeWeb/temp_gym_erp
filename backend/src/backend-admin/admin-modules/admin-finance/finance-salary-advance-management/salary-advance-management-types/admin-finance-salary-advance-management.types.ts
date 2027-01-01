// RESPONSIBILITY: Internal staff owner lookup row and outbox/audit input types for finance-salary-advance-management.
// FLOW: Read/Write Repos -> Orchestrator.

export interface AdvanceStaffOwnerRow {
  readonly id: string;
  readonly primary_branch_id: string;
  readonly full_name: string;
}

export interface AdvanceAuditEventInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}
