// RESPONSIBILITY: Defines TypeScript contracts for auth-logout session revocation flows (Rule 115).
// FLOW: DTO/controller/orchestrator/repository -> shared local types (zero cross-submodule imports).

import type { UserRole } from '@/core/constants/auth.roles.constants';

/** Resolved authenticated actor/session identity extracted strictly from signature-verified JWTs. */
export interface VerifiedLogoutTarget {
  readonly userId: string;
  readonly sessionId: string;
  readonly role: UserRole | null;
  readonly gymId: string | null;
}

/** Input passed to AuthLogoutWriteRepository to revoke a single device session atomically. */
export interface RevokeSessionPersistenceInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly actorRole: string;
  readonly gymId: string | null;
  readonly correlationId: string;
  readonly ipAddress: string | null;
}

/** Result returned by AuthLogoutOrchestratorService to the command controller. */
export interface AuthLogoutCommandResult {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: null; requestId: string };
}
