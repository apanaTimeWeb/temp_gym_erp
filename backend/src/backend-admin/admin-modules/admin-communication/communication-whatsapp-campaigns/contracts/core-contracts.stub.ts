// RESPONSIBILITY: Type-only standalone host contract stub for communication-whatsapp-campaigns (3/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface CommCampaignsCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly redisCache: {
    buildKey(...parts: string[]): string;
    get<T>(key: string): Promise<{ status: string; value: T | null }>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  };
}
