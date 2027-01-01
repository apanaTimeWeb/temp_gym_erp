// RESPONSIBILITY: Pure Redis INFO parser, telemetry math, and safe tenant cache pattern helpers (Rules 75, 89, 106).
// FLOW: QueryService/Orchestrator -> superadmin-cache-management.domain.ts (zero Nest/DB/Redis imports).

import { CACHE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';
import { CacheConnectionStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.enums';

import type { RedisTelemetryWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';

/** Parses Redis INFO sections into a plain lowercase key/value dictionary. */
export function parseRedisInfo(rawInfo: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of rawInfo.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const sep = trimmed.indexOf(':');
    if (sep <= 0) continue;
    result[trimmed.slice(0, sep).toLowerCase()] = trimmed.slice(sep + 1);
  }
  return result;
}

function toSafeNumber(value: string | undefined): number {
  const num = Number(value ?? 0);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

/** Builds truthful disconnected RedisTelemetryWire with zero fabricated metrics. */
export function buildDisconnectedTelemetry(): RedisTelemetryWire {
  return {
    status: CacheConnectionStatus.DISCONNECTED,
    memoryUsagePercent: 0,
    hitRatioPercent: 0,
    totalKeysCached: 0,
    uptimeHours: 0,
  };
}

/** Computes bounded Redis telemetry percentages strictly from real INFO + DBSIZE output. */
export function buildConnectedTelemetry(rawInfo: string, totalKeys: number): RedisTelemetryWire {
  const info = parseRedisInfo(rawInfo);
  const usedMemory = toSafeNumber(info.used_memory);
  const maxMemory = toSafeNumber(info.maxmemory);
  const memoryUsagePercent =
    maxMemory > 0 ? Math.min(100, Math.round((usedMemory / maxMemory) * 1000) / 10) : 0;

  const hits = toSafeNumber(info.keyspace_hits);
  const misses = toSafeNumber(info.keyspace_misses);
  const totalLookups = hits + misses;
  const hitRatioPercent =
    totalLookups > 0 ? Math.min(100, Math.round((hits / totalLookups) * 1000) / 10) : 0;

  const uptimeSeconds = toSafeNumber(info.uptime_in_seconds);
  const uptimeHours = Math.round((uptimeSeconds / 3600) * 10) / 10;

  return {
    status: CacheConnectionStatus.CONNECTED,
    memoryUsagePercent,
    hitRatioPercent,
    totalKeysCached: Math.max(0, Math.trunc(totalKeys)),
    uptimeHours,
  };
}

/** Builds a strict tenant-scoped Redis SCAN pattern matching RedisCacheService.buildKey(). */
export function buildTenantCachePattern(tenantId: string): string {
  return `${CACHE_LIMITS.KEY_PREFIX}*:${tenantId}:*`;
}

/** Normalizes tenantIds into a deduplicated sorted list for stable idempotency fingerprinting. */
export function normalizeTenantIds(tenantIds: readonly string[]): string[] {
  return [...new Set(tenantIds.map((id) => id.trim()))].sort();
}
