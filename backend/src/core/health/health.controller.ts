// RESPONSIBILITY: Exposes root Kubernetes/Docker liveness, readiness, and internal deep health probes (Rules 25, 26, 68).
// FLOW: Probe request -> HealthController -> registered dependency checks -> canonical HTTP status & snapshot.

import {
  Controller,
  Get,
  HttpStatus,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { Public, Roles } from '@/core/decorators/roles.decorator';

/** Health probe callback implemented by host infrastructure (DB, Redis, queues). */
export type HealthCheckCallback = () => Promise<{ healthy: boolean; detail: string }>;

/** Normalized probe payload wrapped automatically by ResponseInterceptor (Rule 28). */
export interface HealthProbeResponse {
  status: 'ok' | 'degraded';
  timestamp: string;
  checks?: Record<string, { healthy: boolean; detail: string }>;
}

/**
 * Root operational health probes exempt from /api/v1 URI versioning (Rule 26).
 * - /health/live: process liveness (public)
 * - /health/ready: dependency reachability (public for orchestrator)
 * - /health/deep: detailed dependency diagnostics (SUPERADMIN only — never public, Rule 68)
 */
@ApiTags('Health')
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  private readonly checks = new Map<string, HealthCheckCallback>();

  /**
   * Registers an infrastructure readiness/deep check callback during bootstrap.
   *
   * @param name - Dependency identifier (e.g. "master_db", "redis").
   * @param check - Async callback probing dependency health.
   */
  registerCheck(name: string, check: HealthCheckCallback): void {
    this.checks.set(name, check);
  }

  /**
   * Liveness probe confirming the Node.js process can respond to HTTP traffic.
   */
  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Process liveness probe (Kubernetes/Docker)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Process is alive.' })
  getLiveness(): HealthProbeResponse {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  /**
   * Readiness probe confirming critical infrastructure dependencies are reachable.
   * Throws HTTP 503 if any registered dependency reports unhealthy.
   */
  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Traffic readiness probe checking core dependencies' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Application is ready for traffic.' })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'One or more dependencies unhealthy.',
  })
  async getReadiness(): Promise<HealthProbeResponse> {
    const { allHealthy } = await this.runChecks();
    if (!allHealthy) {
      throw new ServiceUnavailableException({
        message: 'Application dependencies are not ready.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.TENANT_DB_UNAVAILABLE,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  /**
   * Internal deep health inspection restricted strictly to SUPERADMIN (Rule 68).
   */
  @Roles(UserRole.SUPERADMIN)
  @Get('deep')
  @ApiOperation({ summary: 'Internal deep dependency chain probe (SUPERADMIN only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Detailed dependency health snapshot.' })
  async getDeepHealth(): Promise<HealthProbeResponse> {
    const { allHealthy, results } = await this.runChecks();
    return {
      status: allHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      checks: results,
    };
  }

  /**
   * Runs all registered health checks safely without leaking raw stack traces.
   */
  private async runChecks(): Promise<{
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
