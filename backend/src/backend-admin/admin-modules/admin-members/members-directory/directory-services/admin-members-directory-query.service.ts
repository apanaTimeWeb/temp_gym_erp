// RESPONSIBILITY: Fail-closed read-only query service orchestrating list, summary, detail, and privacy-minimized CSV export (Rules 0G, 35, 53, 106, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + Read/AnalyticsRepos + UnitOfWork(export audit).

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  MEMBERS_DIR_CACHE_CONFIG,
  MEMBERS_DIR_LIMITS,
  MEMBERS_DIR_MESSAGES,
  MEMBERS_DIR_PATTERNS,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import {
  buildMembersCsv,
  computeTenantDateBounds,
  normalizeExpiryRange,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain';
import {
  MembersDirExportLimitException,
  MembersDirInvalidBranchIdException,
  MembersDirInvalidExpiryRangeException,
  MembersDirInvalidIdException,
  MembersDirNotFoundException,
  MembersDirQueryFailedException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions';
import {
  mapMemberRowToDetailWire,
  mapMemberRowToListWire,
  mapMembersSummaryRowToWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper';
import { AdminMembersDirectoryAnalyticsRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-analytics.repository';
import { AdminMembersDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository';

import type {
  AdminMembersFilterQueryDto,
  AdminMembersListQueryDto,
  AdminMembersSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-query.dto';
import type {
  AdminMembersListResult,
  AdminMembersSummaryWire,
  AdminMemberWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service scoped strictly to verified JWT `gymId`. */
@Injectable()
export class AdminMembersDirectoryQueryService {
  private readonly logger = new Logger(AdminMembersDirectoryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly readRepo: AdminMembersDirectoryReadRepository,
    private readonly analyticsRepo: AdminMembersDirectoryAnalyticsRepository,
    private readonly encryption: AesEncryptionService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private normalizeBranchFilter(branchId?: string): string | undefined {
    if (!branchId || branchId.toLowerCase() === 'all') return undefined;
    if (!MEMBERS_DIR_PATTERNS.UUID.test(branchId)) {
      throw new MembersDirInvalidBranchIdException();
    }
    return branchId;
  }

  /** Loads paginated, server-filtered, stably sorted members with masked PII and PaginationMeta. */
  async fetchMembers(query: AdminMembersListQueryDto): Promise<AdminMembersListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    const { from: expiryFrom, to: expiryTo } = normalizeExpiryRange(query.expiryFrom, query.expiryTo);
    const page = query.page ?? MEMBERS_DIR_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MEMBERS_DIR_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'name';
    const sortDir = query.sortDir ?? 'asc';
    const searchKey = query.search ? createHash('sha256').update(query.search).digest('hex').slice(0, 16) : '';
    const cacheId = `${MEMBERS_DIR_CACHE_CONFIG.LIST_PREFIX}:${branchId ?? 'all'}:${page}:${limit}:${sortKey}:${sortDir}:${query.status ?? ''}:${query.gender ?? ''}:${query.plan ?? ''}:${query.expiryFilter ?? ''}:${expiryFrom ?? ''}:${expiryTo ?? ''}:${searchKey}`;
    const cacheKey = this.redisCache.buildKey(MEMBERS_DIR_CACHE_CONFIG.NAMESPACE, gymId, cacheId);

    try {
      const cached = await this.redisCache.get<AdminMembersListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const timezone = await this.analyticsRepo.getTenantTimezone(gymId);
      const bounds = computeTenantDateBounds(new Date(), timezone);
      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        search: query.search,
        status: query.status,
        branchId,
        expiryFilter: query.expiryFilter,
        expiryFrom,
        expiryTo,
        gender: query.gender,
        plan: query.plan,
        bounds,
        sortKey,
        sortDir,
        page,
        limit,
      });

      const result: AdminMembersListResult = {
        data: rows.map(mapMemberRowToListWire),
        meta: buildPaginationMeta(total, page, limit),
        message: MEMBERS_DIR_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, MEMBERS_DIR_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      if (
        error instanceof MembersDirInvalidBranchIdException ||
        error instanceof MembersDirInvalidExpiryRangeException
      ) {
        throw error;
      }
      this.logger.error(
        `Members list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MembersDirQueryFailedException();
    }
  }

  /** Aggregates live operational member KPIs evaluated in tenant business_timezone. */
  async fetchSummary(query: AdminMembersSummaryQueryDto): Promise<AdminMembersSummaryWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    const cacheId = `${MEMBERS_DIR_CACHE_CONFIG.SUMMARY_PREFIX}:${branchId ?? 'all'}`;
    const cacheKey = this.redisCache.buildKey(MEMBERS_DIR_CACHE_CONFIG.NAMESPACE, gymId, cacheId);

    try {
      const cached = await this.redisCache.get<AdminMembersSummaryWire>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const timezone = await this.analyticsRepo.getTenantTimezone(gymId);
      const bounds = computeTenantDateBounds(new Date(), timezone);
      const row = await this.analyticsRepo.getSummary(gymId, branchId, bounds, timezone);
      const summary = mapMembersSummaryRowToWire(row);
      await this.redisCache.set(cacheKey, summary, MEMBERS_DIR_CACHE_CONFIG.TTL_SECONDS);
      return summary;
    } catch (error) {
      if (error instanceof MembersDirInvalidBranchIdException) throw error;
      this.logger.error(
        `Members summary query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MembersDirQueryFailedException();
    }
  }

  /** Fetches single member profile for drawer view (Aadhaar masked; cross-tenant returns 404). */
  async fetchMemberById(memberId: string): Promise<AdminMemberWire> {
    if (!MEMBERS_DIR_PATTERNS.UUID.test(memberId)) {
      throw new MembersDirInvalidIdException();
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.readRepo.findById(gymId, memberId);
      if (!row) throw new MembersDirNotFoundException();
      return mapMemberRowToDetailWire(row, (cipher) => this.encryption.decrypt(cipher));
    } catch (error) {
      if (error instanceof MembersDirNotFoundException) throw error;
      this.logger.error(
        `Member detail query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MembersDirQueryFailedException();
    }
  }

  /** Generates formula-safe 7-column non-PII CSV and records redacted export audit row. */
  async exportMembers(
    actor: AuthenticatedActor,
    query: AdminMembersFilterQueryDto,
  ): Promise<string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    const { from: expiryFrom, to: expiryTo } = normalizeExpiryRange(query.expiryFrom, query.expiryTo);

    try {
      const timezone = await this.analyticsRepo.getTenantTimezone(gymId);
      const bounds = computeTenantDateBounds(new Date(), timezone);
      const { rows, exceededLimit } = await this.readRepo.findForExport({
        gymId,
        search: query.search,
        status: query.status,
        branchId,
        expiryFilter: query.expiryFilter,
        expiryFrom,
        expiryTo,
        gender: query.gender,
        plan: query.plan,
        bounds,
      });
      if (exceededLimit) throw new MembersDirExportLimitException();

      const csv = buildMembersCsv(rows);
      const ds = await this.tenantDbManager.getCurrentTenantDataSource();
      await this.unitOfWork.execute(ds, async (session) => {
        await this.analyticsRepo.recordExportAudit(session.manager, {
          gymId,
          branchId: branchId ?? null,
          actorId: actor.userId,
          actorRole: actor.role,
          correlationId: requestId,
          rowCount: rows.length,
          filterSummary: {
            branchId: branchId ?? null,
            status: query.status ?? null,
            gender: query.gender ?? null,
            plan: query.plan ?? null,
            expiryFilter: query.expiryFilter ?? null,
            hasSearch: query.search ? 'true' : 'false',
          },
        });
      });
      return csv;
    } catch (error) {
      if (
        error instanceof MembersDirExportLimitException ||
        error instanceof MembersDirInvalidBranchIdException ||
        error instanceof MembersDirInvalidExpiryRangeException
      ) {
        throw error;
      }
      this.logger.error(
        `Members export failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MembersDirQueryFailedException();
    }
  }
}
