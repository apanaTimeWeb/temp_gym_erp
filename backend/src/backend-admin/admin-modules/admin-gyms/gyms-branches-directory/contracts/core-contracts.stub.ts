// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* & @/infrastructure/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Canonical ApiFailure envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiFailureStub {
  success: false;
  message: string;
  data: null;
  error: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: Array<{ field: string; message: string }>;
}

/** Universal discriminated union response stub. */
export type HostApiResponseStub<T> = HostApiSuccessStub<T> | HostApiFailureStub;

/** Ambient authenticated actor claim shape required by gyms-branches-directory routes. */
export interface HostAuthenticatedActorStub {
  userId: string;
  role: 'ADMIN';
  deviceSessionId: string;
  permVersion: number;
}

/** Ambient TenantContext contract (Layer 2 gymId extracted strictly from JWT). */
export interface HostTenantContextStub {
  getGymId(): string;
  getRequestId(): string;
}

/** Ambient TenantDataSourceManager contract (Layer 1 DB-per-tenant pool router). */
export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}
