// RESPONSIBILITY: Ambient host contract declarations enabling standalone compilation (Rule 0A.2 #7).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 5 injected host contracts 1:1 (excluded from prod runtime).

export interface HostMasterDataSourceProviderStub {
  getDataSource(): Promise<unknown>;
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}

export interface HostTenantContextStub {
  getGymId(): string;
  getBranchId(): string;
  getRequestId(): string;
}

export interface HostUnitOfWorkStub {
  execute<T>(
    dataSource: unknown,
    work: (session: { manager: unknown; onAfterCommit(hook: () => Promise<void> | void): void }) => Promise<T>,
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
