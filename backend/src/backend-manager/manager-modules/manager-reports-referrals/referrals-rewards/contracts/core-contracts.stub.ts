// RESPONSIBILITY: Isolated test-only host contract stubs for standalone compilation of referrals-rewards (Rule 08, Gate 10).
// FLOW: Used ONLY by isolated test harness; NEVER imported by production controllers, services, or module wiring.

export interface StubTenantContextService {
  getGymId(): string;
  getBranchId(): string;
  getRequestId(): string;
}

export interface StubTenantDataSourceManagerService {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface StubUnitOfWorkSession {
  manager: unknown;
  onAfterCommit(fn: () => Promise<void> | void): void;
}

export interface StubUnitOfWorkService {
  execute<T>(ds: unknown, work: (session: StubUnitOfWorkSession) => Promise<T>): Promise<T>;
}

export interface StubIdempotencyService {
  executeOnce<T>(
    opts: {
      dataSource: unknown;
      actorId: string;
      tenantScope: string;
      endpoint: string;
      idempotencyKey: string | undefined;
      payload: unknown;
    },
    work: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; body: T; replayed: boolean }>;
}

export interface StubRedisCacheService {
  buildKey(...parts: string[]): string;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
}
