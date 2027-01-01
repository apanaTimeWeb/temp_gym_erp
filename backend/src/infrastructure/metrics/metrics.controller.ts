// RESPONSIBILITY: Exposes root Prometheus /metrics scraping endpoint (Rules 26 & 32).
// FLOW: Internal monitoring scrape -> MetricsController -> MetricsService.getMetricsSnapshot() -> text/plain exposition.

import {
  Controller,
  Get,
  Header,
  HttpStatus,
  NotFoundException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { Roles } from '@/core/decorators/roles.decorator';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { MetricsService } from '@/infrastructure/metrics/metrics.service';

/**
 * Prometheus metrics endpoint exempt from /api/v1 versioning (Rule 26).
 * Guarded to SUPERADMIN by default; restrict further at ingress/network policy in production.
 */
@ApiTags('Metrics')
@Controller({ path: 'metrics', version: VERSION_NEUTRAL })
export class MetricsController {
  constructor(
    private readonly appConfig: AppConfigService,
    private readonly metricsService: MetricsService,
    private readonly tenantPools: TenantDataSourceManagerService,
  ) {}

  /**
   * Returns current Prometheus metrics snapshot in text exposition format.
   */
  @Roles(UserRole.SUPERADMIN)
  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiOperation({ summary: 'Prometheus metrics exposition endpoint (internal/SUPERADMIN)' })
  async getMetrics(): Promise<string> {
    // BUG-0316: Honor validated METRICS_ENABLED flag (Rule 13 & Rule 32).
    if (!this.appConfig.get('METRICS_ENABLED')) {
      throw new NotFoundException({
        message: 'Metrics endpoint is disabled by configuration.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: CORE_ERROR_CODES.SYSTEM_NOT_FOUND,
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    this.metricsService.setActiveTenantPools(this.tenantPools.getActivePoolCount());
    return this.metricsService.getMetricsSnapshot();
  }
}
