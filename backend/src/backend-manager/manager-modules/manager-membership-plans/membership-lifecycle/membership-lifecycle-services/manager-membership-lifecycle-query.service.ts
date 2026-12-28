// RESPONSIBILITY: Read-side service for plans catalog, plan detail, and membership overview (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> PlansRepo/SubscriptionsRepo -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  MEMBERSHIP_CACHE_CONFIG,
  MEMBERSHIP_LIMITS,
  MEMBERSHIP_PATTERNS,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import { isRenewalCandidate } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';
import {
  MembershipInvalidIdException,
  MembershipPlanNotFoundException,
  MembershipQueryFailedException,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import {
  toMemberOptionWire,
  toPlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-mappers/manager-membership-lifecycle.mapper';
import { ManagerMembershipPlansRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';

import type { ManagerPlansListQueryDto } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-query.dto';
import type {
  MembershipOverviewWire,
  PlanListServiceResult,
  PlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerMembershipLifecycleQueryService {
  private readonly logger = new Logger(ManagerMembershipLifecycleQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly plansRepo: ManagerMembershipPlansRepository,
    private readonly subsRepo: ManagerMembershipSubscriptionsRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Lists paginated and filtered membership plans returning `{ plans, total }` + PaginationMeta. */
  async findAllPlans(query: ManagerPlansListQueryDto): Promise<PlanListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? MEMBERSHIP_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MEMBERSHIP_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(
        MEMBERSHIP_CACHE_CONFIG.NAMESPACE,
        scope,
        MEMBERSHIP_CACHE_CONFIG.VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        MEMBERSHIP_CACHE_CONFIG.NAMESPACE,
        scope,
        `plans:${version}:${query.search ?? ''}:${query.tier ?? 'all'}:${query.status ?? 'all'}:${query.sortBy ?? 'name'}:${query.sortOrder ?? 'asc'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<PlanListServiceResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const { rows, total } = await this.plansRepo.findPaginatedPlans({
        gymId, branchId, search: query.search, tier: query.tier, status: query.status,
        sortKey: query.sortBy ?? 'name', sortDir: query.sortOrder ?? 'asc', page, limit,
      });
      const result: PlanListServiceResult = {
        data: { plans: rows.map(toPlanWire), total },
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, MEMBERSHIP_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(`Plans list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MembershipQueryFailedException();
    }
  }

  /** Fetches a single membership plan visible to the caller's gym/branch. */
  async findPlanByIdOrThrow(id: string): Promise<PlanWire> {
    if (!MEMBERSHIP_PATTERNS.UUID.test(id)) throw new MembershipInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.plansRepo.findPlanById(gymId, branchId, id);
      if (!row) throw new MembershipPlanNotFoundException();
      return toPlanWire(row);
    } catch (error) {
      if (error instanceof MembershipPlanNotFoundException) throw error;
      this.logger.error(`Plan detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MembershipQueryFailedException();
    }
  }

  /** Returns branch member options and tenant-TZ renewal candidates for membership lifecycle forms. */
  async fetchMembershipOverview(): Promise<MembershipOverviewWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const timezone = await this.subsRepo.getTenantTimezone(gymId);
      const rows = await this.subsRepo.fetchOverviewRows(gymId, branchId);
      const memberOptions = rows.map(toMemberOptionWire);
      const renewalCandidates = rows
        .filter((row) => isRenewalCandidate(row.end_date, timezone))
        .map(toMemberOptionWire);
      return { memberOptions, renewalCandidates };
    } catch (error) {
      this.logger.error(`Membership overview failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MembershipQueryFailedException();
    }
  }
}
