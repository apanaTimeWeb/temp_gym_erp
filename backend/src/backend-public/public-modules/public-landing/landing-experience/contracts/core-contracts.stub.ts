// RESPONSIBILITY: Ambient host stub declarations enabling standalone compilation of landing-experience (Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}
