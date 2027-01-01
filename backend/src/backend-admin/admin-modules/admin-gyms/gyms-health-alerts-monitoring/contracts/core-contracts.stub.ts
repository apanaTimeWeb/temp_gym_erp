// RESPONSIBILITY: Type-only standalone host contract stub for gyms-health-alerts-monitoring (5/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface HealthAlertsCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly unitOfWork: { execute<T>(ds: unknown, work: (s: unknown) => Promise<T>): Promise<T> };
  readonly idempotency: { executeOnce<T>(opts: unknown, work: () => Promise<T>): Promise<unknown> };
  readonly redisCache: {
    buildKey(ns: string, scope: string, key: string): string;
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  };
}
