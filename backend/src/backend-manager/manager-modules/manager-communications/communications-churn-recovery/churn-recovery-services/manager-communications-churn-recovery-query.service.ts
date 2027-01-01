// RESPONSIBILITY: Read-side service for churned members list and churn KPIs with scoped versioned caching (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  CHURN_RECOVERY_CACHE_CONFIG,
  CHURN_RECOVERY_LIMITS,
  WIN_BACK_CAMPAIGN_LABELS,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import { ChurnRecoveryQueryFailedException } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-exceptions/manager-communications-churn-recovery.exceptions';
import {
  toChurnedMemberWire,
  toChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-mappers/manager-communications-churn-recovery.mapper';
import { ManagerCommChurnRecoveryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-read.repository';

import type { ChurnedMembersQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-query.dto';
import type {
  ChurnedMembersListServiceResult,
  ChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerCommChurnRecoveryQueryService {
  private readonly logger = new Logger(ManagerCommChurnRecoveryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerCommChurnRecoveryReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async resolveVersion(scope: string): Promise<string> {
    const verKey = this.redisCache.buildKey(
      CHURN_RECOVERY_CACHE_CONFIG.NAMESPACE,
      scope,
      CHURN_RECOVERY_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    const verCached = await this.redisCache.get<string>(verKey);
    return verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
  }

  private async resolveTodayInTenantTz(gymId: string): Promise<string> {
    const rawTz = await this.readRepo.findTenantTimezone(gymId);
    const safeTz = isValidIanaTimezone(rawTz) ? rawTz : WIN_BACK_CAMPAIGN_LABELS.DEFAULT_TIMEZONE;
    return formatDateInTimezone(new Date(), safeTz);
  }

  /** Lists paginated churned members returning direct ChurnedMember[] + PaginationMeta. */
  async findChurnedMembers(
    query: ChurnedMembersQueryDto,
  ): Promise<ChurnedMembersListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? CHURN_RECOVERY_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? CHURN_RECOVERY_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const version = await this.resolveVersion(scope);
      const searchHash = query.search
        ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        CHURN_RECOVERY_CACHE_CONFIG.NAMESPACE,
        scope,
        `members:${version}:${searchHash}:${query.reason ?? 'all'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<ChurnedMembersListServiceResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const today = await this.resolveTodayInTenantTz(gymId);
      const { rows, total } = await this.readRepo.findChurnedMembers({
        gymId,
        branchId,
        search: query.search,
        reason: query.reason,
        page,
        limit,
      });

      const result: ChurnedMembersListServiceResult = {
        data: rows.map((row) => toChurnedMemberWire(row, today)),
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, CHURN_RECOVERY_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Churned members query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ChurnRecoveryQueryFailedException();
    }
  }

  /** Computes authoritative churn recovery KPIs from tenant-scoped database rows. */
  async getChurnKpis(): Promise<ChurnKpiWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const scope = `${gymId}:${branchId}`;
      const version = await this.resolveVersion(scope);
      const cacheKey = this.redisCache.buildKey(
        CHURN_RECOVERY_CACHE_CONFIG.NAMESPACE,
        scope,
        `kpis:${version}`,
      );
      const cached = await this.redisCache.get<ChurnKpiWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const today = await this.resolveTodayInTenantTz(gymId);
      const rows = await this.readRepo.findAllForKpis(gymId, branchId);
      const kpis = toChurnKpiWire(rows, today);
      await this.redisCache.set(cacheKey, kpis, CHURN_RECOVERY_CACHE_CONFIG.TTL_SECONDS);
      return kpis;
    } catch (error) {
      this.logger.error(
        `Churn KPIs query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ChurnRecoveryQueryFailedException();
    }
  }
}
