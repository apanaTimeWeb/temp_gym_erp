// RESPONSIBILITY: Isolated test-only host contract stubs for standalone compilation of exercise-library (Rule 08, Gate 10).
export interface StubTenantContextService { getGymId(): string; getBranchId(): string; getRequestId(): string; }
export interface StubTenantDataSourceManagerService { getCurrentTenantDataSource(): Promise<unknown>; }
export interface StubUnitOfWorkService { execute<T>(ds: unknown, work: (s: { manager: unknown; onAfterCommit(fn: () => Promise<void> | void): void }) => Promise<T>): Promise<T>; }
export interface StubIdempotencyService { executeOnce<T>(opts: unknown, work: () => Promise<{ statusCode: number; body: T }>): Promise<{ statusCode: number; body: T; replayed: boolean }>; }
export interface StubRedisCacheService { buildKey(...parts: string[]): string; set(key: string, value: string, ttlSeconds: number): Promise<void>; }
