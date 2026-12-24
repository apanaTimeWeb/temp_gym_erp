// RESPONSIBILITY: Type-only standalone host contract stub for finance-branch-profit-and-loss (3/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface BranchPnlCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly redisCache: {
    buildKey(ns: string, scope: string, key: string): string;
    get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  };
}
