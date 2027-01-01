// RESPONSIBILITY: Authoritative enums for system-ops-cache-management wire contracts (Rule 95).
// FLOW: Domain helpers, mappers, services, and DTOs -> superadmin-cache-management.enums.ts.

/** Frozen wire status enum matching FE CacheStatusSchema. */
export enum CacheConnectionStatus {
  CONNECTED = 'CONNECTED',
  DISCONNECTED = 'DISCONNECTED',
  STALE = 'STALE',
}
