// RESPONSIBILITY: Host core contract type stub for isolated attendance-tracking verification (Rule 0G, Gate 10).
export interface CoreContractsStub {
  readonly tenantContext: 'TenantContextService';
  readonly tenantDataSourceManager: 'TenantDataSourceManagerService';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly redisCache: 'RedisCacheService';
}
