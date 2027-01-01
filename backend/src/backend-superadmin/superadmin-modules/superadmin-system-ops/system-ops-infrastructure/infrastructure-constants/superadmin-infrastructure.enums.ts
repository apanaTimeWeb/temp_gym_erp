// RESPONSIBILITY: Authoritative enums for system-ops-infrastructure wire contracts (Rule 95).
// FLOW: Domain helpers, mappers, services, and DTOs -> superadmin-infrastructure.enums.ts.

/** Frozen wire status enum matching FE NodeStatusSchema. */
export enum InfrastructureNodeStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
}

/** Optional URL statusFilter values accepted by GET /api/v1/superadmin/system-ops/infrastructure. */
export enum InfrastructureNodeFilter {
  ALL = 'ALL',
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
}
