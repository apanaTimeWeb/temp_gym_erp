// RESPONSIBILITY: Read-side service for plans catalog, plan detail, and membership overview (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> PlansRepo/SubscriptionsRepo -> Mapper -> wire DTO.

import { createHash } from 'node:crypto';

import { Injectable, Logger, Optional } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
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
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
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
      const searchHash = query.search?.trim()
        ? createHash('sha256').update(query.search.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const cacheKey = this.redisCache.buildKey(
        MEMBERSHIP_CACHE_CONFIG.NAMESPACE,
        scope,
        `plans:${version}:${searchHash}:${query.tier ?? 'all'}:${query.status ?? 'all'}:${query.sortBy ?? 'name'}:${query.sortOrder ?? 'asc'}:${page}:${limit}`,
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
      const [rows, transferBranchOptions] = await Promise.all([
        this.subsRepo.fetchOverviewRows(gymId, branchId),
        this.subsRepo.fetchTargetBranches ? this.subsRepo.fetchTargetBranches(gymId, branchId) : Promise.resolve([]),
      ]);
      const memberOptions = rows.map(toMemberOptionWire);
      const renewalCandidates = rows
        .filter((row) => isRenewalCandidate(row.end_date, timezone))
        .map(toMemberOptionWire);
      return { memberOptions, renewalCandidates, transferBranchOptions };
    } catch (error) {
      this.logger.error(`Membership overview failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MembershipQueryFailedException();
    }
  }

  /** Lists membership plan change requests scoped to caller gym and branch (Rule 0G, IMP-0048). */
  async fetchChangeRequests(status?: string): Promise<Array<{
    id: string; subscriptionId: string | null; requestedPlanId: string; planName: string | null;
    requestType: string; reason: string | null; status: string; decidedAt: string | null; createdAt: string;
  }>> {
    if (!this.tenantDbManager) return [];
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const cleanStatus = status?.trim().toUpperCase();
    const allowed = new Set(['PENDING', 'APPROVED', 'REJECTED']);
    const statusParam = cleanStatus && allowed.has(cleanStatus) ? cleanStatus : null;
    const rows = (await ds.query(
      `SELECT r."id", r."subscription_id", r."requested_plan_id", p."name" AS "plan_name",
              r."request_type", r."reason", r."status", r."decided_at", r."created_at"
       FROM "membership_change_requests" r
       LEFT JOIN "membership_plans" p ON p."id" = r."requested_plan_id" AND p."gym_id" = r."gym_id"
       WHERE r."gym_id" = $1::uuid
         AND r."branch_id" = $2::uuid
         AND r."deleted_at" IS NULL
         AND ($3::text IS NULL OR r."status"::text = $3)
       ORDER BY r."created_at" DESC`,
      [gymId, branchId, statusParam],
    )) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      subscriptionId: r.subscription_id ? String(r.subscription_id) : null,
      requestedPlanId: String(r.requested_plan_id),
      planName: r.plan_name ? String(r.plan_name) : null,
      requestType: String(r.request_type ?? 'PLAN_CHANGE'),
      reason: r.reason ? String(r.reason) : null,
      status: String(r.status),
      decidedAt: r.decided_at instanceof Date ? r.decided_at.toISOString() : (r.decided_at ? String(r.decided_at) : null),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
    }));
  }
}
