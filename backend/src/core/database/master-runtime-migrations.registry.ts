// RESPONSIBILITY: Pure core-only ordered migration registry for MASTER_DB foundation tables (Rule 24A).
// FLOW: src/database/master-runtime-migrations.registry.ts spreads CORE migrations before feature migrations.

import { CorePlatformCreatePlatformFoundationTables1766476800000 } from '@/core/database/migrations/1766476800000-CorePlatform-CreatePlatformFoundationTables';

/**
 * Pure core platform MASTER_DB migrations (zero imports from infrastructure or feature modules).
 * Feature module migrations are composed at src/database/master-runtime-migrations.registry.ts.
 */
export const MASTER_RUNTIME_MIGRATIONS = [
  CorePlatformCreatePlatformFoundationTables1766476800000,
] as const;
