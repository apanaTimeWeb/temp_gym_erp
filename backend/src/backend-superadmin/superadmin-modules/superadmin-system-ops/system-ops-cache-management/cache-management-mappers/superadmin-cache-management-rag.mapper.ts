// RESPONSIBILITY: Escaped secret-free Markdown formatters for cache-management GET ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> omits Redis credentials, hostnames, and tenant PII.

import type {
  CacheTenantWire,
  RedisTelemetryWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats Redis telemetry into clean Markdown bullets (zero host/auth metadata). */
export function mapRedisTelemetryToRag(telemetry: RedisTelemetryWire): string {
  return [
    '# Redis Cache Telemetry',
    '',
    `- **Status:** ${telemetry.status}`,
    `- **Memory Usage:** ${telemetry.memoryUsagePercent}%`,
    `- **Hit Ratio:** ${telemetry.hitRatioPercent}%`,
    `- **Total Keys Cached:** ${telemetry.totalKeysCached}`,
    `- **Uptime Hours:** ${telemetry.uptimeHours}`,
  ].join('\n');
}

/** Formats active tenant picker list into an escaped PII-free Markdown table. */
export function mapCacheTenantsToRag(items: readonly CacheTenantWire[]): string {
  const lines = [
    '# Cache Flush Eligible Tenants',
    '',
    `Total tenants: ${items.length}`,
    '',
    '| ID | Name |',
    '| --- | --- |',
  ];
  for (const item of items) {
    lines.push(`| ${escapeMd(item.id)} | ${escapeMd(item.name)} |`);
  }
  return lines.join('\n');
}
