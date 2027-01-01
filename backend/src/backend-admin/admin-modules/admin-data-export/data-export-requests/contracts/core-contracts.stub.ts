// RESPONSIBILITY: Type-only standalone host contract stub for data-export-requests (4/7 core slots; zero prod imports).
// FLOW: Offline compilation & harness verification -> matches host infrastructure contracts.

export interface DataExportCoreContractsStub {
  readonly tenantContext: { getGymId(): string; getRequestId(): string };
  readonly tenantDbManager: { getCurrentTenantDataSource(): Promise<unknown> };
  readonly unitOfWork: { execute<T>(ds: unknown, work: (s: unknown) => Promise<T>): Promise<T> };
  readonly idempotency: { executeOnce<T>(opts: unknown, work: () => Promise<T>): Promise<unknown> };
}
