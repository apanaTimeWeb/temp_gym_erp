// RESPONSIBILITY: Ambient host contract declarations matching real src/core & src/infrastructure signatures 1:1 (Rule 0A.2 #7 & Rule 90 Gate 7).
// FLOW: Standalone sub-module tsc check -> mirrors 6 consumed host contracts (never imported at prod runtime).

export interface HostMasterDataSourceProviderStub {
  getDataSource(): Promise<unknown>;
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface HostTenantContextStub {
  getGymId(): string;
  getTenantScope(): { gymId?: string; branchId?: string; tenantDbKey?: string };
  getRequestId(): string;
}

export interface HostUnitOfWorkStub {
  execute<T>(
    dataSource: unknown,
    work: (session: {
      manager: unknown;
      onAfterCommit(hook: () => Promise<void> | void): void;
    }) => Promise<T>,
    timeoutMs?: number,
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
