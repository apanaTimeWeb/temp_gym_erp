// RESPONSIBILITY: Read-only query service for sales overview and referral revenue attribution with scoped Redis cache and Rule 109 BIGINT currency safety.
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo / ReferralRepo -> Mapper -> ApiResponse.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALES_OVERVIEW_CACHE_CONFIG,
  SALES_OVERVIEW_LIMITS,
  SALES_OVERVIEW_MESSAGES,
  SALES_OVERVIEW_PATTERNS,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';
import {
  assertOptionalIsoCurrency,
  resolveOverviewDateWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-domain/admin-sales-overview.domain';
import {
  SalesOverviewBranchNotFoundException,
  SalesOverviewInvalidCurrencyException,
  SalesOverviewInvalidIdException,
  SalesOverviewInvalidRangeException,
  SalesOverviewQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-exceptions/admin-sales-overview.exceptions';
import {
  mapReferralRows,
  mergeOverviewSeries,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-mappers/admin-sales-overview.mapper';
import { AdminSalesOverviewReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-read.repository';
import { AdminSalesOverviewReferralRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-referral.repository';

import type { SalesOverviewQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-dto/admin-sales-overview-query.dto';
import type {
  ReferralDataPoint,
  SalesOverviewData,
  SalesOverviewResult,
  SalesReferralsResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

/** Query service strictly reading TENANT_DB (`3/7` core slots; zero mutations/sibling coupling). */
@Injectable()
export class AdminSalesOverviewQueryService {
  private readonly logger = new Logger(AdminSalesOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminSalesOverviewReadRepository,
    private readonly referralRepo: AdminSalesOverviewReferralRepository,
  ) {}

  private normalizeBranchFilter(raw: string | undefined): string | undefined {
    if (!raw || raw.trim() === '' || raw.trim().toUpperCase() === 'ALL') return undefined;
    const trimmed = raw.trim();
    if (!SALES_OVERVIEW_PATTERNS.UUID.test(trimmed)) throw new SalesOverviewInvalidIdException();
    return trimmed;
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(SALES_OVERVIEW_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  private rethrowOrWrap(error: unknown, requestId: string, gymId: string, op: string): never {
    if (
      error instanceof SalesOverviewInvalidIdException ||
      error instanceof SalesOverviewInvalidRangeException ||
      error instanceof SalesOverviewInvalidCurrencyException ||
      error instanceof SalesOverviewBranchNotFoundException
    ) { throw error; }
    this.logger.error(`Sales overview ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new SalesOverviewQueryFailedException();
  }

  /** Computes settled payment revenue & new-member time series grouped in tenant timezone. */
  async fetchOverview(query: SalesOverviewQueryDto): Promise<SalesOverviewResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branchId = this.normalizeBranchFilter(query.branchId);
      const currencyFilter = assertOptionalIsoCurrency(query.currency);
      const range = query.range ?? SALES_OVERVIEW_LIMITS.DEFAULT_RANGE;
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(
        SALES_OVERVIEW_CACHE_CONFIG.NAMESPACE,
        gymId,
        `ov:${ver}:${branchId ?? 'ALL'}:${range}:${query.startDate ?? '-'}:${query.endDate ?? '-'}:${currencyFilter ?? 'AUTO'}`,
      );
      const cached = await this.redisCache.get<SalesOverviewData>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: SALES_OVERVIEW_MESSAGES.OVERVIEW_FETCHED, data: cached.value, requestId };
      }

      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new SalesOverviewBranchNotFoundException();
      }
      const tz = await this.readRepo.getTenantTimezone(gymId);
      const window = resolveOverviewDateWindow(range, tz, query.startDate, query.endDate);
      const currencyTotalsRaw = await this.readRepo.queryCurrencyTotals(gymId, window, branchId, currencyFilter);
      const activeCurrency = currencyFilter ?? currencyTotalsRaw[0]?.currency ?? SALES_OVERVIEW_LIMITS.DEFAULT_CURRENCY;
      const [paymentRows, memberRows] = await Promise.all([
        this.readRepo.queryPaymentBuckets(gymId, window, activeCurrency, branchId),
        this.readRepo.queryMemberBuckets(gymId, window, branchId),
      ]);

      const data: SalesOverviewData = {
        monthlyRevenue: mergeOverviewSeries(paymentRows, memberRows, activeCurrency),
        currency: activeCurrency,
        hasMixedCurrencies: currencyTotalsRaw.length > 1,
        currencyTotals: currencyTotalsRaw.map((c) => ({
          currency: c.currency,
          revenueMinor: c.revenue_minor || '0',
          transactionCount: Number(c.transaction_count || 0),
        })),
        range: window.range,
        startDate: window.startDate,
        endDate: window.endDate,
        timezone: window.timezone,
        granularity: window.granularity,
      };
      await this.redisCache.set(cacheKey, data, SALES_OVERVIEW_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: SALES_OVERVIEW_MESSAGES.OVERVIEW_FETCHED, data, requestId };
    } catch (error) {
      this.rethrowOrWrap(error, requestId, gymId, 'overview');
    }
  }

  /** Attributes settled payment revenue by referral source and ISO-4217 currency. */
  async fetchReferralSources(query: SalesOverviewQueryDto): Promise<SalesReferralsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branchId = this.normalizeBranchFilter(query.branchId);
      const currencyFilter = assertOptionalIsoCurrency(query.currency);
      const range = query.range ?? SALES_OVERVIEW_LIMITS.DEFAULT_RANGE;
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(
        SALES_OVERVIEW_CACHE_CONFIG.NAMESPACE,
        gymId,
        `ref:${ver}:${branchId ?? 'ALL'}:${range}:${query.startDate ?? '-'}:${query.endDate ?? '-'}:${currencyFilter ?? 'ALL'}`,
      );
      const cached = await this.redisCache.get<ReferralDataPoint[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: SALES_OVERVIEW_MESSAGES.REFERRALS_FETCHED, data: cached.value, requestId };
      }

      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new SalesOverviewBranchNotFoundException();
      }
      const tz = await this.readRepo.getTenantTimezone(gymId);
      const window = resolveOverviewDateWindow(range, tz, query.startDate, query.endDate);
      const rows = await this.referralRepo.queryReferralRevenueRows(gymId, window, branchId, currencyFilter);
      const data = mapReferralRows(rows);
      await this.redisCache.set(cacheKey, data, SALES_OVERVIEW_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: SALES_OVERVIEW_MESSAGES.REFERRALS_FETCHED, data, requestId };
    } catch (error) {
      this.rethrowOrWrap(error, requestId, gymId, 'referral-sources');
    }
  }
}
