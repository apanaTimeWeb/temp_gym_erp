// RESPONSIBILITY: Ambient host contract declarations enabling standalone compilation (Rule 0A.2 #7).
// FLOW: Isolated ZIP tsc --noEmit -> mirrors the 2 injected host contracts 1:1 (excluded from prod runtime).

export interface HostTenantContextStub {
  getGymId(): string;
  getBranchId(): string;
  getRequestId(): string;
}

export interface HostTenantDataSourceManagerStub {
  getCurrentTenantDataSource(): Promise<unknown>;
}
