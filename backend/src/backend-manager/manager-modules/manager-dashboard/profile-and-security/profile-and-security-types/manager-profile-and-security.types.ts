// RESPONSIBILITY: TypeScript contracts for raw DB rows, wire responses, and idempotency command results.
// FLOW: Repositories -> Raw rows -> Domain -> Mapper -> Wire response.

import type { UserRole } from '@/core/constants/auth.roles.constants';

/** Sanitized row read from MASTER_DB.users joined with active MANAGER membership (zero password_hash). */
export interface RawManagerProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  created_at: Date | string;
}

/** Internal credential row used solely inside password verification (NEVER serialize). */
export interface RawManagerCredentialRow {
  id: string;
  password_hash: string;
}

/** Read-only branch name lookup row from TENANT_DB.branches. */
export interface RawManagerBranchRow {
  name: string;
}

/** Public wire shape matching FE ManagerProfileAndSecurityData 1:1. */
export interface ManagerProfileWireData {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  branchName: string;
  joinedAt: string;
  avatarInitial: string;
}

/** Public wire payload for PATCH /api/v1/manager/profile/password. */
export interface ManagerPasswordUpdateWireData extends Record<string, unknown> {
  updated: true;
  revokedOtherSessions: number;
}

/** Standard envelope returned directly by command controller for replay header parity. */
export interface ManagerProfileCommandEnvelope<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Result returned by orchestrator distinguishing fresh execution vs idempotency replay. */
export interface ManagerProfileCommandResult<T> {
  replayed: boolean;
  statusCode: number;
  body: ManagerProfileCommandEnvelope<T>;
}

/** Stored non-secret metadata in MASTER_DB.idempotency_keys for profile update replays. */
export interface StoredProfileIdempotencyMeta extends Record<string, unknown> {
  userId: string;
  updatedAt: string;
}
