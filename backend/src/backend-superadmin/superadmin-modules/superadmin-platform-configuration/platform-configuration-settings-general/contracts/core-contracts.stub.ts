// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by settings-general (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SettingsGeneralCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly tenantContext: 'TenantContextService';
  readonly encryption: 'AesEncryptionService';
  readonly auditLogEntity: 'AuditLogEntity';
  readonly eventsOutboxEntity: 'EventsOutboxEntity';
}
