// RESPONSIBILITY: Read-only query service for gym health alerts list and summary with tenant-scoped Redis caching and ?format=rag support.
// FLOW: QueryController -> QueryService -> RedisCacheService (versioned key) -> ReadRepository -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HEALTH_ALERTS_CACHE_CONFIG,
  HEALTH_ALERTS_MESSAGES,
  HEALTH_ALERTS_PAGINATION,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';
import {
  escapeLikePattern,
  parseOptionalBranchId,
  parseSeverityFilter,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-domain/admin-gyms-health-alerts-monitoring.domain';
import {
  HealthAlertsInvalidIdException,
  HealthAlertsInvalidSeverityException,
  HealthAlertsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import {
  formatAlertsListAsRag,
  formatAlertsSummaryAsRag,
  mapHealthAlertRow,
  mapHealthAlertsSummaryRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-mappers/admin-gyms-health-alerts-monitoring.mapper';
import { AdminGymsHealthAlertsMonitoringReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-read.repository';

import type {
  HealthAlertsSummaryQueryDto,
  ListHealthAlertsQueryDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-dto/admin-gyms-health-alerts-monitoring-query.dto';
import type {
  GymHealthAlertsListResult,
  GymHealthAlertsSummaryResult,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';

/** Read-only query service with tenant-versioned Redis cache and safe error mapping. */
@Injectable()
export class AdminGymsHealthAlertsMonitoringQueryService {
  private readonly logger = new Logger(AdminGymsHealthAlertsMonitoringQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminGymsHealthAlertsMonitoringReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(HEALTH_ALERTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const cached = await this.redisCache.get<string>(verKey);
    return cached.status === 'HIT' && cached.value ? cached.value : 'v0';
  }

  async listAlerts(query: ListHealthAlertsQueryDto): Promise<GymHealthAlertsListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const severity = parseSeverityFilter(query.severity);
    const branchId = parseOptionalBranchId(query.branchId);
    const searchEscaped = escapeLikePattern(query.search);
    const page = query.page ?? HEALTH_ALERTS_PAGINATION.DEFAULT_PAGE;
    const limit = query.limit ?? HEALTH_ALERTS_PAGINATION.DEFAULT_LIMIT;

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(
        HEALTH_ALERTS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${ver}:list:${branchId ?? 'all'}:${severity ?? 'all'}:${searchEscaped ?? ''}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<GymHealthAlertsListResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, total } = await this.readRepo.findAlerts({
          gymId,
          branchId,
          severity,
          searchEscaped,
          page,
          limit,
        });
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        payload = {
          success: true,
          message: HEALTH_ALERTS_MESSAGES.LIST_OK,
          data: rows.map(mapHealthAlertRow),
          meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, HEALTH_ALERTS_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatAlertsListAsRag(payload.data, payload.meta.total);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof HealthAlertsInvalidIdException || error instanceof HealthAlertsInvalidSeverityException) throw error;
      this.logger.error(`Health alerts list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new HealthAlertsQueryFailedException();
    }
  }

  async getSummary(query: HealthAlertsSummaryQueryDto): Promise<GymHealthAlertsSummaryResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = parseOptionalBranchId(query.branchId);

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(
        HEALTH_ALERTS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${ver}:summary:${branchId ?? 'all'}`,
      );
      const cached = await this.redisCache.get<GymHealthAlertsSummaryResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const row = await this.readRepo.fetchSummary(gymId, branchId);
        payload = {
          success: true,
          message: HEALTH_ALERTS_MESSAGES.SUMMARY_OK,
          data: mapHealthAlertsSummaryRow(row),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, HEALTH_ALERTS_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatAlertsSummaryAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof HealthAlertsInvalidIdException) throw error;
      this.logger.error(`Health alerts summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new HealthAlertsQueryFailedException();
    }
  }
}
