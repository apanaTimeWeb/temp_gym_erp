// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 6 injected host contracts 1:1.

export interface HostTenantContextStub {
  getGymId(): string;
  getRequestId(): string;
  requireActor(): { userId: string; role: 'ADMIN'; deviceSessionId: string; permVersion: number };
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface HostUnitOfWorkStub {
  execute<T>(
    dataSource: unknown,
    work: (session: { manager: unknown; onAfterCommit(hook: () => Promise<void> | void): void }) => Promise<T>,
  ): Promise<T>;
}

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

export interface HostAesEncryptionServiceStub {
  encrypt(plaintext: string): string;
  decrypt(payload: string): string;
}

export interface HostRedisCacheServiceStub {
  buildKey(namespace: string, tenantOrGlobal: string, identifier: string): string;
  get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delMany(keys: readonly string[]): Promise<void>;
}
