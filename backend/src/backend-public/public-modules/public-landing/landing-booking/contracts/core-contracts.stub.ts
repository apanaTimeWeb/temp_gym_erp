// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> resolves @/core/* & @/infrastructure/* signatures 1:1 with host monolith.

/** Canonical ApiSuccess envelope stub mirrored 1:1 from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Canonical ApiFailure envelope stub mirrored 1:1 from src/core/types/api-response.types.ts. */
export interface HostApiFailureStub {
  success: false;
  message: string;
  data: null;
  error: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
}

/** Ambient declaration of host TenantContext accessors consumed by landing-booking. */
export interface HostTenantContextStub {
  getRequestId(): string;
}
