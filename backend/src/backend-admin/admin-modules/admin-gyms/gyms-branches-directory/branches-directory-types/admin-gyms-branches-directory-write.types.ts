// RESPONSIBILITY: Declares internal persistence and audit input types for gyms-branches-directory write flows (Rules 75, 89).
// FLOW: OrchestratorService <-> WriteRepository -> TENANT_DB.branches.

/** Persisted branch row returned by write repository operations. */
export interface PersistedBranchRow {
  readonly id: string;
  readonly gym_id: string;
  readonly code: string;
  readonly name: string;
  readonly gst_number: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly opening_time: string | null;
  readonly closing_time: string | null;
  readonly max_capacity: number | null;
  readonly timezone: string;
  readonly currency: string;
  readonly is_primary: boolean;
  readonly is_active: boolean;
}

/** Input shape for inserting a new branch row. */
export interface CreateBranchPersistInput {
  readonly gymId: string;
  readonly code: string;
  readonly name: string;
  readonly gstNumber: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly openingTime: string | null;
  readonly closingTime: string | null;
  readonly maxCapacity: number | null;
  readonly timezone: string;
  readonly currency: string;
  readonly isPrimary: boolean;
}

/** Input shape for writing an immutable audit log and outbox event atomically. */
export interface BranchAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
