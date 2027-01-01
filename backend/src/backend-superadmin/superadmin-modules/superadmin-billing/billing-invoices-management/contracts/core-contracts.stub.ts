// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors host @/core/* & @/infrastructure/* signatures 1:1.

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Ambient declaration of authenticated actor claims required by invoice management routes. */
export interface HostAuthenticatedActorStub {
  userId: string;
  role: 'SUPERADMIN';
  deviceSessionId: string;
  permVersion: number;
}

/** Ambient private storage port signature mirrored from S3StorageService. */
export interface HostStorageServiceStub {
  putBuffer(objectKey: string, body: Buffer, contentType: string): Promise<void>;
  createPresignedDownloadUrl(objectKey: string, ttlSeconds?: number): Promise<string>;
}
