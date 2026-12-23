// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by system-ops-infrastructure (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SystemOpsInfrastructureCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly redisClient: 'RedisClientService';
  readonly metrics: 'MetricsService';
  readonly tenantContext: 'TenantContextService';
}
