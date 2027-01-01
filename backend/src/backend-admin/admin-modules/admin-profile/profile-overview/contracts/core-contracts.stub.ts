// RESPONSIBILITY: Type-only standalone host contract stub for profile-overview (6/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface ProfileOverviewCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly masterDb: { getDataSource(): Promise<unknown> };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly unitOfWork: { execute<T>(ds: unknown, fn: (session: unknown) => Promise<T>): Promise<T> };
  readonly idempotency: { executeOnce<T>(ctx: unknown, fn: () => Promise<T>): Promise<T> };
  readonly redisCache: {
    buildKey(ns: string, scope: string, key: string): string;
    get<T>(key: string): Promise<{ status: 'HIT' | 'MISS' | 'BYPASS'; value: T | null }>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
    delMany(keys: readonly string[]): Promise<void>;
  };
}
