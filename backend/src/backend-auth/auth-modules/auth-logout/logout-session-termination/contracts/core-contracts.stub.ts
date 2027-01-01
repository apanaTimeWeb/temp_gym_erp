// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* signatures 1:1.

/** Canonical ApiSuccess<null> envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostLogoutSuccessStub {
  success: true;
  message: string;
  data: null;
  requestId: string;
}
