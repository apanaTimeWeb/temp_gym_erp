// RESPONSIBILITY: Declares internal SQL row contracts, command envelopes, and security posture types (Rules 4, 28, 70, 82).
// FLOW: Repositories -> raw typed rows -> Mappers/Domain/Services -> Response DTOs.

import type { HttpStatus } from '@nestjs/common';

/** Parameterized read row from MASTER_DB.users joined with auth_user_tenant_memberships (never includes password_hash). */
export interface RawTrainerSecurityPostureRow {
  id: string;
  email: string;
  mfa_enabled: boolean;
  is_active: boolean;
  updated_at: Date | string;
  active_session_count: number | string;
}

/** Internal credential row used strictly for constant-time scrypt verification (NEVER serialize). */
export interface RawTrainerSecurityCredentialRow {
  id: string;
  password_hash: string;
}

/** Trusted scope metadata injected into MASTER_DB security write repository methods. */
export interface TrainerSecurityMutationScope {
  userId: string;
  gymId: string;
  branchId: string | null;
  correlationId: string;
  ipAddress: string | null;
}

/** Canonical JSON success envelope preserving data: null for FE Zod parity (Rule 28). */
export interface TrainerSecurityCommandEnvelope<TData> {
  success: true;
  message: string;
  data: TData;
  requestId: string;
}

/** Result returned by Orchestrator carrying HTTP status and idempotency replay flag (Rule 103). */
export interface TrainerSecurityCommandResult<TData> {
  replayed: boolean;
  statusCode: HttpStatus;
  body: TrainerSecurityCommandEnvelope<TData>;
}

/** Local wire shape for GET /api/v1/trainer/trainer_profile/security posture endpoint. */
export interface TrainerSecurityPostureWireData {
  id: string;
  email: string;
  mfaEnabled: boolean;
  accountActive: boolean;
  activeSessionCount: number;
  passwordLastUpdatedAt: string;
}
