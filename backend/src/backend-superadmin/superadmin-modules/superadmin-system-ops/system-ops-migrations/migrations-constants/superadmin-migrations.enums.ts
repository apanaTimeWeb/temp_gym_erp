// RESPONSIBILITY: Authoritative enums for system-ops-migrations wire contracts (Rule 95).
// FLOW: DTOs, domain helpers, repositories, and mappers -> superadmin-migrations.enums.ts.

/** Wire status enum aligned 1:1 with FE MigrationStatusSchema. */
export enum MigrationWireStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  ROLLED_BACK = 'ROLLED_BACK',
  SUCCESS = 'SUCCESS',
  ROLLBACK = 'ROLLBACK',
}

/** Optional URL status filter accepted by GET /api/v1/superadmin/system-ops/migrations. */
export enum MigrationFilterStatus {
  ALL = 'ALL',
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  ROLLED_BACK = 'ROLLED_BACK',
  ROLLBACK = 'ROLLBACK',
}
