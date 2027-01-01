// RESPONSIBILITY: Behavioral unit tests covering Prometheus parsing, uptime formatting, live probe filtering, and RAG escaping (Rules 101, 113, 117).
// FLOW: Jest -> pure helpers + createInfrastructureTestHarness().

import {
  InfrastructureNodeFilter,
  InfrastructureNodeStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.enums';
import { parsePrometheusApiHealth } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-domain/superadmin-infrastructure-metrics.domain';
import {
  estimateHistogramPercentileMs,
  formatUptimeDuration,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-domain/superadmin-infrastructure.domain';
import { mapInfrastructureNodesToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-mappers/superadmin-infrastructure-rag.mapper';
import { SuperadminInfrastructureQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-services/superadmin-infrastructure-query.service';
import { createInfrastructureTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-tests/harness/infrastructure.harness';

describe('SuperadminInfrastructure unit behavior', () => {
  it('formats uptime durations and parses Prometheus metrics without fabricating traffic', () => {
    expect(formatUptimeDuration(90061)).toBe('1d 1h');
    expect(formatUptimeDuration(3720)).toBe('1h 2m');
    expect(formatUptimeDuration(45)).toBe('0m');

    const emptyBuckets = new Map<number, number>();
    expect(estimateHistogramPercentileMs(emptyBuckets, 0.95)).toBe(0);

    const snapshot = [
      'gym_erp_http_requests_total{method="GET",route="/api/v1/superadmin/gyms",status_code="200"} 18',
      'gym_erp_http_requests_total{method="POST",route="/api/v1/superadmin/gyms",status_code="500"} 2',
      'gym_erp_http_request_duration_seconds_bucket{method="GET",route="/api/v1/superadmin/gyms",status_code="200",le="0.05"} 10',
      'gym_erp_http_request_duration_seconds_bucket{method="GET",route="/api/v1/superadmin/gyms",status_code="200",le="0.2"} 18',
      'gym_erp_http_request_duration_seconds_bucket{method="POST",route="/api/v1/superadmin/gyms",status_code="500",le="0.5"} 2',
    ].join('\n');

    const health = parsePrometheusApiHealth(snapshot, 120, [
      {
        event_name: 'SUPERADMIN.BACKUP.TRIGGERED',
        occurred_at: '2026-12-23T12:00:00.000Z',
        status: 'FAILED',
      },
    ]);
    expect(health.summary.requestsPerMinute).toBe(10);
    expect(health.summary.errorsPercent).toBe(10);
    expect(health.summary.p50).toBe(50);
    expect(health.summary.p95).toBe(500);
    expect(health.endpoints[0]?.name).toBe('/api/v1/superadmin/gyms');
    expect(health.incidents[0]?.title).toBe('SUPERADMIN.BACKUP.TRIGGERED');
  });

  it('probes DB/Redis status honestly, filters by statusFilter, returns [] uptime, and escapes RAG', async () => {
    const moduleRef = await createInfrastructureTestHarness({
      readRepo: {
        pingMasterDatabase: jest.fn().mockResolvedValue(false),
        listRecentFailedOutboxEvents: jest.fn().mockResolvedValue([]),
      },
      redisClient: {
        isEnabled: () => false,
        checkHealth: async () => ({ healthy: true, detail: 'noop' }),
      },
    });
    const querySvc = moduleRef.get(SuperadminInfrastructureQueryService);

    const all = await querySvc.listNodes();
    expect(all.find((n) => n.id === 'master-db')?.status).toBe(InfrastructureNodeStatus.DOWN);
    expect(all.find((n) => n.id === 'redis-cache')?.status).toBe(InfrastructureNodeStatus.DEGRADED);

    const downOnly = await querySvc.listNodes(InfrastructureNodeFilter.DOWN);
    expect(downOnly).toHaveLength(1);
    expect(downOnly[0]?.id).toBe('master-db');

    expect(await querySvc.getUptimeHistory()).toEqual([]);
    expect(
      mapInfrastructureNodesToRag([
        {
          id: 'n1',
          name: 'host | primary\nnode',
          region: 'local',
          status: InfrastructureNodeStatus.HEALTHY,
          cpuPercent: null,
          memoryPercent: 40,
          diskPercent: null,
          uptime: '1h 0m',
          lastChecked: '2026-12-23T12:00:00Z',
        },
      ]),
    ).toContain('host \\| primary node');
  });
});
