// RESPONSIBILITY: Type-only standalone host contract stub for reports-cross-domain-overview (3/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface CrossDomainOverviewCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly redisCache: {
    buildKey(ns: string, scope: string, key: string): string;
    get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  };
}
