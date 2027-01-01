// RESPONSIBILITY: Ambient host contract declarations enabling standalone compilation (Rule 0A.2 #7).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 5 injected host contracts 1:1 (excluded from prod runtime).

export interface HostTenantContextStub {
  getGymId(): string;
  getBranchId(): string;
  getRequestId(): string;
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface HostUnitOfWorkStub {
  execute<T>(ds: unknown, work: (session: { manager: unknown }) => Promise<T>): Promise<T>;
}

export interface HostIdempotencyStub {
  executeOnce<T>(
    args: { dataSource: unknown; actorId: string; tenantScope: string; endpoint: string; idempotencyKey?: string; payload: unknown },
    work: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ statusCode: number; body: T; replayed: boolean }>;
}

export interface HostAesEncryptionStub {
  encrypt(plaintext: string): string;
}
