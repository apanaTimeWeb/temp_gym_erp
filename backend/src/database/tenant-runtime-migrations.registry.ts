// RESPONSIBILITY: Explicit chronological ordered host registry for ALL TENANT_DB migrations (Rule 24A).
// FLOW: Host composition layer (AppModule & scripts/run-migrations.ts) -> aggregates pure core + feature TENANT_DB migrations.

import { TENANT_RUNTIME_MIGRATIONS as CORE_TENANT_MIGRATIONS } from '@/core/database/tenant-runtime-migrations.registry';

/**
 * Authoritative host-level ordered TENANT_DB migrations registry (ZERO wildcard globs — Rule 24A).
 * Wave 3+ TENANT_DB migrations append here in chronological timestamp order.
 */
export const TENANT_RUNTIME_MIGRATIONS = [...CORE_TENANT_MIGRATIONS] as const;
