// RESPONSIBILITY: Holds shared singleton health-check callbacks so Core HealthController and InfrastructureModule never split instances (Rule 68).
// FLOW: InfrastructureModule.onModuleInit() -> HealthRegistryService.register() -> HealthController reads/runs checks.

import { Injectable } from '@nestjs/common';

/** Health probe callback implemented by host infrastructure (DB, Redis, queues). */
export type HealthCheckCallback = () => Promise<{ healthy: boolean; detail: string }>;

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
    results: Record<string, { healthy: boolean; detail: string }>;
  }> {
    const results: Record<string, { healthy: boolean; detail: string }> = {};
    let allHealthy = true;

    for (const [name, callback] of this.checks.entries()) {
      try {
        const outcome = await callback();
        results[name] = outcome;
        if (!outcome.healthy) {
          allHealthy = false;
        }
      } catch {
        results[name] = { healthy: false, detail: 'Probe execution failed.' };
        allHealthy = false;
      }
    }

    return { allHealthy, results };
  }
}
