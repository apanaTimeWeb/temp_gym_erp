// RESPONSIBILITY: Frozen wire contract interfaces for system-ops-infrastructure (Rules 28, 89).
// FLOW: Repositories/Domain/Services -> Controllers -> FE Zod schemas.

import type { InfrastructureNodeStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.enums';

/** Frozen FE InfrastructureNodeSchema wire payload. */
export interface InfrastructureNodeWire {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly status: InfrastructureNodeStatus;
  readonly cpuPercent: number | null;
  readonly memoryPercent: number | null;
  readonly diskPercent: number | null;
  readonly uptime: string;
  readonly lastChecked: string;
}

/** Frozen FE SuperadminInfrastructureUptimePointSchema wire payload. */
export interface InfrastructureUptimePointWire {
  readonly timestamp: string;
  readonly uptimePercent: number;
}

/** Frozen FE SuperadminInfrastructureV1DataSchema wire payload. */
export interface InfrastructureApiHealthWire {
  readonly summary: {
    readonly requestsPerMinute: number;
    readonly errorsPercent: number;
    readonly p50: number;
    readonly p95: number;
    readonly p99: number;
  };
  readonly endpoints: Array<{
    readonly name: string;
    readonly p50: number;
    readonly p95: number;
    readonly p99: number;
    readonly errors: number;
  }>;
  readonly incidents: Array<{
    readonly title: string;
    readonly impact: string;
    readonly started: string;
    readonly status: string;
  }>;
}

/** Raw failed outbox row projected into sanitized incident items (zero raw stack/error leaks). */
export interface RawFailedOutboxRow {
  readonly event_name: string;
  readonly occurred_at: Date | string;
  readonly status: string;
}
