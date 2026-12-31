// RESPONSIBILITY: Defines TypeScript contracts for real ghost-session exit & restoration (BUG-0255, Rule 115).
// FLOW: Controller/orchestrator/mapper -> shared local types (zero cross-submodule imports).

/** Result returned by POST /api/v1/auth/exit-ghost-login after revoking ghost session & updating ledger. */
export interface AuthGhostRestoreResult {
  readonly restored: boolean;
  readonly cookiesRestored: boolean;
  readonly impersonationSessionId: string | null;
  readonly endedAt: string;
  readonly replayed: boolean;
  readonly body: {
    success: true;
    message: string;
    data: {
      restored: true;
      cookiesRestored: boolean;
      impersonationSessionId: string | null;
      endedAt: string;
    };
    requestId: string;
  };
}
