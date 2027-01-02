// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* & @/infrastructure/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Ambient declaration of compact JWT claims signed by auth-login (Rule 52). */
export interface HostCompactJwtClaimsStub {
  sub: string;
  role: 'SUPERADMIN' | 'ADMIN' | 'MANAGER' | 'TRAINER' | 'MEMBER';
  deviceSessionId: string;
  permVersion: number;
  gymId?: string;
  branchId?: string;
}
