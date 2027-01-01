// RESPONSIBILITY: Isolated test-only host contract stubs for standalone compilation of store-order-management (Rule 08, Gate 10).
// FLOW: Used ONLY by isolated test harness; NEVER imported by production code.

export interface StubTenantContextService {
  getGymId(): string;
  getBranchId(): string;
  getRequestId(): string;
}

export interface StubTenantDataSourceManagerService {
  getCurrentTenantDataSource(): Promise<unknown>;
}
