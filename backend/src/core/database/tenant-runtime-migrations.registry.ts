// RESPONSIBILITY: Explicit chronological ordered migration registry for TENANT_DB (Rule 24A & Rule 39).
// FLOW: New TENANT_DB migration -> appended here in same PR -> TenantDataSourceManager provisioning runner.

import { CorePlatformCreatePlatformFoundationTables1766476800000 } from '@/core/database/migrations/1766476800000-CorePlatform-CreatePlatformFoundationTables';

/**
 * Authoritative ordered list of TENANT_DB migrations executed per provisioned tenant database (Rule 24A & Rule 39).
 * Separated strictly from MASTER_RUNTIME_MIGRATIONS.
 */
export const TENANT_RUNTIME_MIGRATIONS = [
  CorePlatformCreatePlatformFoundationTables1766476800000,
] as const;
