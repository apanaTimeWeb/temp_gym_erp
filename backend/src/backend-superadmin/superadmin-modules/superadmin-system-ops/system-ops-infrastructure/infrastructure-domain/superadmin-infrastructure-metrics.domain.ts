// RESPONSIBILITY: Pure Prometheus exposition text parser for API health metrics (Rules 75, 89, 113).
// FLOW: QueryService -> parsePrometheusApiHealth -> InfrastructureApiHealthWire.

import { INFRASTRUCTURE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.constants';
import {
  estimateHistogramPercentileMs,
  mergeCumulativeSeries,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-domain/superadmin-infrastructure.domain';

import type {
  InfrastructureApiHealthWire,
  RawFailedOutboxRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-types/superadmin-infrastructure.types';

function parseLabel(labelBlock: string, key: string): string {
  const match = new RegExp(`${key}="([^"]*)"`).exec(labelBlock);
  return match ? match[1]! : '';
}

/** Parses prom-client exposition text into real API health metrics without fabricating traffic. */
export function parsePrometheusApiHealth(
  snapshot: string,
  uptimeSeconds: number,
  failedEvents: readonly RawFailedOutboxRow[],
): InfrastructureApiHealthWire {
  let totalRequests = 0;
  const seriesBuckets = new Map<string, { route: string; buckets: Map<number, number> }>();
  const routeErrors = new Map<string, number>();

  for (const line of snapshot.split(/\r?\n/)) {
    const reqMatch = /^gym_erp_http_requests_total\{([^}]*)\}\s+([0-9.eE+-]+)/.exec(line);
    if (reqMatch) {
      const value = Number(reqMatch[2]);
      if (!Number.isFinite(value) || value < 0) continue;
      const route = parseLabel(reqMatch[1]!, 'route') || 'unknown';
      const status = Number(parseLabel(reqMatch[1]!, 'status_code'));
      totalRequests += value;
      routeErrors.set(route, (routeErrors.get(route) ?? 0) + (status >= 500 ? value : 0));
      continue;
    }
    const bktMatch =
      /^gym_erp_http_request_duration_seconds_bucket\{([^}]*)\}\s+([0-9.eE+-]+)/.exec(line);
    if (!bktMatch) continue;
    const rawLe = parseLabel(bktMatch[1]!, 'le');
    const le = rawLe === '+Inf' ? Infinity : Number(rawLe);
    const count = Number(bktMatch[2]);
    if (!Number.isFinite(count) || count < 0) continue;
    const route = parseLabel(bktMatch[1]!, 'route') || 'unknown';
    const sKey = `${parseLabel(bktMatch[1]!, 'method')}|${route}|${parseLabel(bktMatch[1]!, 'status_code')}`;
    const entry = seriesBuckets.get(sKey) ?? { route, buckets: new Map<number, number>() };
    entry.buckets.set(le, count);
    seriesBuckets.set(sKey, entry);
  }

  const allSeries = [...seriesBuckets.values()];
  const globalMerged = mergeCumulativeSeries(allSeries.map((s) => s.buckets));
  const routes = new Set([...routeErrors.keys(), ...allSeries.map((s) => s.route)]);
  const endpoints = [...routes]
    .map((name) => {
      const merged = mergeCumulativeSeries(
        allSeries.filter((s) => s.route === name).map((s) => s.buckets),
      );
      return {
        name,
        p50: estimateHistogramPercentileMs(merged, 0.5),
        p95: estimateHistogramPercentileMs(merged, 0.95),
        p99: estimateHistogramPercentileMs(merged, 0.99),
        errors: Math.round(routeErrors.get(name) ?? 0),
      };
    })
    .sort((a, b) => b.errors - a.errors || b.p95 - a.p95)
    .slice(0, INFRASTRUCTURE_LIMITS.MAX_ENDPOINT_ROWS);
  const incidents = failedEvents.slice(0, INFRASTRUCTURE_LIMITS.MAX_INCIDENT_ROWS).map((row) => ({
    title: row.event_name,
    impact: 'Outbox event delivery failed',
    started:
      row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
    status: row.status,
  }));
  const uptimeMinutes = Math.max(1, uptimeSeconds / 60);
  const errorRequests = [...routeErrors.values()].reduce((s, v) => s + v, 0);

  return {
    summary: {
      requestsPerMinute: Math.round((totalRequests / uptimeMinutes) * 10) / 10,
      errorsPercent:
        totalRequests > 0
          ? Math.min(100, Math.round((errorRequests / totalRequests) * 1000) / 10)
          : 0,
      p50: estimateHistogramPercentileMs(globalMerged, 0.5),
      p95: estimateHistogramPercentileMs(globalMerged, 0.95),
      p99: estimateHistogramPercentileMs(globalMerged, 0.99),
    },
    endpoints,
    incidents,
  };
}
