// RESPONSIBILITY: Minimal compile-time stub documenting approved host primitives consumed by support-tickets-management (Rule 0G-C).
// FLOW: Standalone type-portability check only — never imported by production NestJS code.

export interface SupportTicketsCoreContractsStub {
  readonly masterDb: 'MasterDataSourceProvider';
  readonly unitOfWork: 'UnitOfWorkService';
  readonly idempotency: 'IdempotencyService';
  readonly tenantContext: 'TenantContextService';
  readonly auditLogEntity: 'AuditLogEntity';
  readonly eventsOutboxEntity: 'EventsOutboxEntity';
}
