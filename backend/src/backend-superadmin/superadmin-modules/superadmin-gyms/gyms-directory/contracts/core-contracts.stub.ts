// RESPONSIBILITY: Ambient host contract declarations for standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* & @/infrastructure/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostGymsApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Ambient declaration of AES-256-GCM encryption contract consumed by gyms-directory (Rule 53). */
export interface HostEncryptionStub {
  encrypt(plaintext: string): string;
  decrypt(payload: string): string;
}
