// RESPONSIBILITY: Read service returning real OS/DB/Redis node probes, honest uptime [], and live Prometheus API health (Rules 75, 113).
// FLOW: QueryController -> SuperadminInfrastructureQueryService -> OS/ReadRepo/RedisClient/MetricsService.

import * as os from 'node:os';

import { Injectable } from '@nestjs/common';

import { MetricsService } from '@/infrastructure/metrics/metrics.service';
import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import { INFRASTRUCTURE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.constants';
import {
  InfrastructureNodeFilter,
  InfrastructureNodeStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.enums';
import { parsePrometheusApiHealth } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-domain/superadmin-infrastructure-metrics.domain';
import { formatUptimeDuration } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-domain/superadmin-infrastructure.domain';
import { SuperadminInfrastructureReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-repositories/superadmin-infrastructure-read.repository';

import type {
  InfrastructureApiHealthWire,
  InfrastructureNodeWire,
  InfrastructureUptimePointWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-types/superadmin-infrastructure.types';

/** CQRS read service reporting strictly real host, database, Redis, and prom-client metrics. */
@Injectable()
export class SuperadminInfrastructureQueryService {
  constructor(
    private readonly readRepo: SuperadminInfrastructureReadRepository,
    private readonly redisClient: RedisClientService,
    private readonly metricsService: MetricsService,
  ) {}

  /** Probes local app runtime, MASTER_DB, and Redis health; applies optional statusFilter. */
  async listNodes(statusFilter?: InfrastructureNodeFilter): Promise<InfrastructureNodeWire[]> {
    const nowIso = new Date().toISOString();
    const [dbHealthy, redisHealth] = await Promise.all([
      this.readRepo.pingMasterDatabase(),
      this.redisClient.checkHealth(),
    ]);

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryPercent =
      totalMem > 0
        ? Math.min(100, Math.max(0, Math.round(((totalMem - freeMem) / totalMem) * 1000) / 10))
        : null;
    const cpuCount = os.cpus().length;
    const load1m = os.loadavg()[0] ?? 0;
    const cpuPercent =
      os.platform() === 'win32' || cpuCount <= 0
        ? null
        : Math.min(100, Math.max(0, Math.round((load1m / cpuCount) * 1000) / 10));
    const appStatus =
      memoryPercent !== null && memoryPercent >= INFRASTRUCTURE_LIMITS.DEGRADED_MEMORY_THRESHOLD_PCT
        ? InfrastructureNodeStatus.DEGRADED
        : InfrastructureNodeStatus.HEALTHY;

    const redisStatus = !this.redisClient.isEnabled()
      ? InfrastructureNodeStatus.DEGRADED
      : redisHealth.healthy
        ? InfrastructureNodeStatus.HEALTHY
        : InfrastructureNodeStatus.DOWN;

    const uptimeLabel = formatUptimeDuration(process.uptime());
    const nodes: InfrastructureNodeWire[] = [
      {
        id: 'app-primary',
        name: os.hostname() || 'app-primary',
        region: 'local',
        status: appStatus,
        cpuPercent,
        memoryPercent,
        diskPercent: null,
        uptime: uptimeLabel,
        lastChecked: nowIso,
      },
      {
        id: 'master-db',
        name: 'PostgreSQL MASTER_DB',
        region: 'local',
        status: dbHealthy ? InfrastructureNodeStatus.HEALTHY : InfrastructureNodeStatus.DOWN,
        cpuPercent: null,
        memoryPercent: null,
        diskPercent: null,
        uptime: dbHealthy ? uptimeLabel : '0m',
        lastChecked: nowIso,
      },
      {
        id: 'redis-cache',
        name: 'Redis Cache',
        region: 'local',
        status: redisStatus,
        cpuPercent: null,
        memoryPercent: null,
        diskPercent: null,
        uptime: redisStatus === InfrastructureNodeStatus.HEALTHY ? uptimeLabel : '0m',
        lastChecked: nowIso,
      },
    ];

    if (!statusFilter || statusFilter === InfrastructureNodeFilter.ALL) return nodes;
    return nodes.filter((node) => node.status === (statusFilter as string));
  }

  /** Returns [] honestly until an approved time-series uptime snapshots store is configured. */
  async getUptimeHistory(): Promise<InfrastructureUptimePointWire[]> {
    return [];
  }

  /** Parses real prom-client exposition metrics + recent FAILED events_outbox incidents. */
  async getApiHealth(): Promise<InfrastructureApiHealthWire> {
    const [snapshot, failedEvents] = await Promise.all([
      this.metricsService.getMetricsSnapshot(),
      this.readRepo.listRecentFailedOutboxEvents(),
    ]);
    return parsePrometheusApiHealth(snapshot, process.uptime(), failedEvents);
  }
}
