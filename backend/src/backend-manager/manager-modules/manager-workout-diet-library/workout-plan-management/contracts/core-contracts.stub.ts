// RESPONSIBILITY: Host core contract type stub for isolated workout-plan-management verification (Rule 0G, Gate 10).
export interface CoreContractsStub {
  readonly tenantContext: 'TenantContextService';
  readonly tenantDataSourceManager: 'TenantDataSourceManagerService';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly redisCache: 'RedisCacheService';
}
