// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by system-ops-jobs (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SystemOpsJobsCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly tenantContext: 'TenantContextService';
  readonly eventsOutboxEntity: 'EventsOutboxEntity';
  readonly auditLogEntity: 'AuditLogEntity';
}
