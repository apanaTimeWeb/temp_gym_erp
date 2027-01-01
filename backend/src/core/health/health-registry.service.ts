// RESPONSIBILITY: Holds shared singleton health-check callbacks so Core HealthController and InfrastructureModule never split instances (Rule 68).
// FLOW: InfrastructureModule.onModuleInit() -> HealthRegistryService.register() -> HealthController reads/runs checks.

import { Injectable } from '@nestjs/common';

/** Health probe callback implemented by host infrastructure (DB, Redis, queues). */
export interface HealthCheckOutcome {
  healthy: boolean;
  detail: string;
  degraded?: boolean;
}

export type HealthCheckCallback = () => Promise<HealthCheckOutcome>;

/**
 * Single DI-managed registry for readiness and deep health checks.
 * Avoids NestJS double-instantiation when a controller was previously listed in both controllers[] and providers[].
 */
@Injectable()
export class HealthRegistryService {
  private readonly checks = new Map<string, HealthCheckCallback>();

  /** Registers an infrastructure readiness/deep check callback during bootstrap. */
  register(name: string, check: HealthCheckCallback): void {
    this.checks.set(name, check);
  }

  /** Runs all registered health checks safely without leaking raw stack traces. */
  async runChecks(): Promise<{
    allHealthy: boolean;
    anyDegraded: boolean;
    results: Record<string, HealthCheckOutcome>;
  }> {
    const results: Record<string, HealthCheckOutcome> = {};
    let allHealthy = true;
    let anyDegraded = false;

    for (const [name, callback] of this.checks.entries()) {
      try {
        const outcome = await callback();
        results[name] = outcome;
        if (!outcome.healthy) {
          allHealthy = false;
        }
        if (outcome.degraded) {
          anyDegraded = true;
        }
      } catch {
        results[name] = { healthy: false, detail: 'Probe execution failed.' };
        allHealthy = false;
      }
    }

    return { allHealthy, anyDegraded, results };
  }
}
