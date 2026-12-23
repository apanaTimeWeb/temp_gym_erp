// RESPONSIBILITY: Explicit chronological ordered migration registry for MASTER_DB (Rule 24A).
// FLOW: New MASTER_DB migration -> appended here in same PR -> DatabaseConfig & CLI migration runner.

import { CorePlatformCreatePlatformFoundationTables1766476800000 } from '@/core/database/migrations/1766476800000-CorePlatform-CreatePlatformFoundationTables';

/**
 * Authoritative ordered list of MASTER_DB migrations (ZERO wildcard globs — Rule 24A).
 * Append newly created MASTER_DB migrations in strict chronological timestamp order.
 */
export const MASTER_RUNTIME_MIGRATIONS = [
  CorePlatformCreatePlatformFoundationTables1766476800000,
] as const;
