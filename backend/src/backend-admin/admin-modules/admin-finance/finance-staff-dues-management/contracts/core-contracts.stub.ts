// RESPONSIBILITY: Ambient host contract declarations enabling standalone offline compilation (Rule 0A.2 #7).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 5 injected host contracts 1:1 (excluded from prod runtime).

export interface HostTenantContextStub {
  getGymId(): string;
  getRequestId(): string;
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface HostUnitOfWorkStub {
  execute<T>(dataSource: unknown, work: (session: unknown) => Promise<T>, timeoutMs?: number): Promise<T>;
}

export interface HostIdempotencyStub {
  executeOnce<T extends Record<string, unknown>>(
    input: unknown,
    action: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ replayed: boolean; statusCode: number; body: T }>;
}

export interface HostRedisCacheServiceStub {
  buildKey(namespace: string, tenantOrGlobal: string, identifier: string): string;
  get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delMany(keys: readonly string[]): Promise<void>;
}
