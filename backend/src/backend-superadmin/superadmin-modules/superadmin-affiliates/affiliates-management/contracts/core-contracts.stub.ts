// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* & @/infrastructure/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Ambient declaration of authenticated actor claims required by affiliates-management routes. */
export interface HostAuthenticatedActorStub {
  userId: string;
  role: 'SUPERADMIN';
  deviceSessionId: string;
  permVersion: number;
}

/** Ambient encryption contract mirrored from src/infrastructure/encryption/aes-encryption.service.ts. */
export interface HostAesEncryptionStub {
  encrypt(plaintext: string): string;
  decrypt(payload: string): string;
}
