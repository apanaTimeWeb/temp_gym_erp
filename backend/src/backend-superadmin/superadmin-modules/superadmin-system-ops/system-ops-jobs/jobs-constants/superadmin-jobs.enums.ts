// RESPONSIBILITY: Authoritative enums for system-ops-jobs wire contracts (Rule 95).
// FLOW: DTOs, domain helpers, repositories, and mappers -> superadmin-jobs.enums.ts.

/** Frozen wire status values matching FE BackgroundJobSchema. */
export enum BackgroundJobStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  DELAYED = 'DELAYED',
  CANCELLED = 'CANCELLED',
}

/** Optional URL status filter accepted by GET /api/v1/superadmin/system-ops/jobs. */
export enum BackgroundJobFilterStatus {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  DELAYED = 'DELAYED',
  CANCELLED = 'CANCELLED',
}
