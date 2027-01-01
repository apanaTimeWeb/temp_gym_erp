// RESPONSIBILITY: Ambient host contract declarations for gyms-detail standalone compilation (Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* signatures.

/** Canonical ApiSuccess envelope stub. */
export interface HostGymDetailSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}
