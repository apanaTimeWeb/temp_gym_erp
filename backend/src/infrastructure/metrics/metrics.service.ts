// RESPONSIBILITY: Collects Prometheus HTTP, error, queue, and tenant DB pool metrics (Rule 32).
// FLOW: Middleware/Services record counters & histograms -> MetricsController scrapes Registry -> Prometheus.

import { Injectable } from '@nestjs/common';

import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

/**
 * Centralized Prometheus metrics registry tracking the three observability pillars (Rule 32).
 */
@Injectable()
export class MetricsService {
  private readonly registry = new Registry();
  private readonly httpRequestsTotal: Counter<string>;
  private readonly httpRequestDurationSeconds: Histogram<string>;
  private readonly activeTenantPoolsGauge: Gauge<string>;

  constructor() {
    collectDefaultMetrics({ register: this.registry });

    this.httpRequestsTotal = new Counter({
      name: 'gym_erp_http_requests_total',
      help: 'Total count of HTTP requests processed',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.registry],
    });

    this.httpRequestDurationSeconds = new Histogram({
      name: 'gym_erp_http_request_duration_seconds',
      help: 'HTTP request latency histogram in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.025, 0.05, 0.1, 0.2, 0.5, 1, 2.5, 5],
      registers: [this.registry],
    });

    this.activeTenantPoolsGauge = new Gauge({
      name: 'gym_erp_active_tenant_db_pools',
      help: 'Number of currently initialized per-tenant PostgreSQL DataSource pools',
      registers: [this.registry],
    });
  }

  /**
   * Records a single completed HTTP request sample.
   */
  recordHttpRequest(method: string, route: string, statusCode: string, durationMs: number): void {
    this.httpRequestsTotal.inc({ method, route, status_code: statusCode });
    this.httpRequestDurationSeconds.observe(
      { method, route, status_code: statusCode },
      durationMs / 1000,
    );
  }

  /**
   * Updates active tenant pool gauge for connection-budget alerting (Rule 63).
   */
  setActiveTenantPools(count: number): void {
    this.activeTenantPoolsGauge.set(Math.max(0, count));
  }

  /**
   * Exposes the Prometheus content type header string.
   */
  getContentType(): string {
    return this.registry.contentType;
  }

  /**
   * Serializes all metrics in Prometheus exposition text format.
   */
  async getMetricsSnapshot(): Promise<string> {
    return this.registry.metrics();
  }
}
