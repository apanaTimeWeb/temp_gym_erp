// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by system-ops-backups (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SystemOpsBackupsCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly tenantContext: 'TenantContextService';
  readonly storage: 'S3StorageService';
  readonly auditLogEntity: 'AuditLogEntity';
  readonly eventsOutboxEntity: 'EventsOutboxEntity';
}
