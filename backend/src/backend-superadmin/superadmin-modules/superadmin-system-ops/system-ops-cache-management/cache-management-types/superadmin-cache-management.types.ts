// RESPONSIBILITY: Frozen wire contracts and result types for system-ops-cache-management (Rules 28, 89).
// FLOW: Repositories/Services -> Controllers -> FE Zod schemas.

import type { CacheConnectionStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.enums';
import type { HttpStatus } from '@nestjs/common';

/** Frozen FE RedisTelemetrySchema wire shape. */
export interface RedisTelemetryWire {
  readonly status: CacheConnectionStatus;
  readonly memoryUsagePercent: number;
  readonly hitRatioPercent: number;
  readonly totalKeysCached: number;
  readonly uptimeHours: number;
}

/** Frozen FE SuperadminInfrastructureTenantSchema wire shape (zero PII). */
export interface CacheTenantWire {
  readonly id: string;
  readonly name: string;
}

/** Canonical envelope wrapper returned by idempotent cache flush mutations. */
export interface IdempotentCacheResult<T> {
  readonly statusCode: HttpStatus;
  readonly replayed: boolean;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
