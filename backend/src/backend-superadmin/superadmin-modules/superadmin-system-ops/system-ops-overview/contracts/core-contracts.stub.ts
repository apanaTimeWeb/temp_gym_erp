// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by system-ops-overview (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SystemOpsOverviewCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly redisClient: 'RedisClientService';
  readonly tenantContext: 'TenantContextService';
}
