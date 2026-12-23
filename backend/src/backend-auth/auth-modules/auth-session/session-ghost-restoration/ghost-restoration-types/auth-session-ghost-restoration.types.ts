// RESPONSIBILITY: Defines TypeScript contracts for session-ghost-restoration stub acknowledgement (Rule 115).
// FLOW: Controller/orchestrator/mapper -> shared local types (zero cross-submodule imports).

/** Acknowledgement returned by the documented ghost-session exit stub endpoint (Rule 81). */
export interface AuthGhostRestoreResult {
  readonly restored: boolean;
  readonly stub: true;
  readonly body: { success: true; message: string; data: null; requestId: string };
}
