// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by system-ops-cache-management (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SystemOpsCacheManagementCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly tenantContext: 'TenantContextService';
  readonly redisClient: 'RedisClientService';
  readonly auditLogEntity: 'AuditLogEntity';
  readonly eventsOutboxEntity: 'EventsOutboxEntity';
}
