// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7 & Gate 10).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 7 injected host contracts 1:1 (never imported in production runtime).

/** Canonical ApiSuccess envelope stub mirrored from src/core/types/api-response.types.ts. */
export interface HostApiSuccessStub<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Ambient TenantContext contract (Layer 2 gymId derived strictly from JWT). */
export interface HostTenantContextStub {
  getGymId(): string;
  getRequestId(): string;
  requireActor(): { userId: string; role: 'ADMIN'; deviceSessionId: string; permVersion: number };
}

/** Ambient TenantDataSourceManager contract (Layer 1 DB-per-tenant router). */
export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

/** Ambient MasterDataSourceProvider contract (read-only MASTER_DB catalog lookup). */
export interface HostMasterDataSourceProviderStub {
  getDataSource(): Promise<unknown>;
}

/** Ambient UnitOfWork contract for single-DB atomic transactions and afterCommit hooks. */
export interface HostUnitOfWorkStub {
  execute<T>(
    dataSource: unknown,
    work: (session: { manager: unknown; onAfterCommit(hook: () => Promise<void> | void): void }) => Promise<T>,
  ): Promise<T>;
}

/** Ambient IdempotencyService contract enforcing UUIDv4 replay & 409 mismatch detection. */
export interface HostIdempotencyServiceStub {
  executeOnce<T extends Record<string, unknown>>(
    input: {
      dataSource: unknown;
      actorId: string;
      tenantScope: string;
      endpoint: string;
      idempotencyKey: string | undefined;
      payload: unknown;
    },
    action: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ replayed: boolean; statusCode: number; body: T }>;
}

/** Ambient AesEncryptionService contract (AES-256-GCM at rest). */
export interface HostAesEncryptionServiceStub {
  encrypt(plaintext: string): string;
  decrypt(payload: string): string;
}

/** Ambient RedisCacheService contract (tenant-scoped read-through cache + afterCommit invalidation). */
export interface HostRedisCacheServiceStub {
  buildKey(namespace: string, tenantOrGlobal: string, identifier: string): string;
  get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delMany(keys: readonly string[]): Promise<void>;
}
