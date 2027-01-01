// RESPONSIBILITY: Ambient host contract declarations for team-management standalone compilation (Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* signatures.

/** Canonical ApiSuccess envelope stub. */
export interface HostTeamApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}
