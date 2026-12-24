// RESPONSIBILITY: Fail-closed query service for staff financial summary KPIs and chronological double-entry ledger entries (Rules 0G, 106, 109, 118, 119).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + ReadRepos -> BIGINT-safe wire DTOs.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  STAFF_LEDGER_CACHE_CONFIG,
  STAFF_LEDGER_LIMITS,
  STAFF_LEDGER_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';
import {
  buildLedgerEntriesWithRunningBalance,
  resolveTenantPeriodMonth,
  sortLedgerEntries,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-domain/admin-finance-staff-ledger-management.domain';
import {
  StaffLedgerBranchNotFoundException,
  StaffLedgerInvalidIdException,
  StaffLedgerQueryFailedException,
  StaffLedgerStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-exceptions/admin-finance-staff-ledger-management.exceptions';
import { mapSummaryRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-mappers/admin-finance-staff-ledger-management.mapper';
import { AdminFinanceStaffLedgerManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-read.repository';
import { AdminFinanceStaffLedgerManagementSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-summary-read.repository';

import type {
  StaffLedgerListQueryDto,
  StaffLedgerSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-dto/admin-finance-staff-ledger-management-query.dto';
import type {
  FinanceStaffLedgerSummaryWire,
  LedgerEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminFinanceStaffLedgerManagementQueryService {
  private readonly logger = new Logger(AdminFinanceStaffLedgerManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly ledgerRepo: AdminFinanceStaffLedgerManagementReadRepository,
    private readonly summaryRepo: AdminFinanceStaffLedgerManagementSummaryReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Returns live HR/finance summary KPIs sourced strictly from TENANT_DB rows. */
  async fetchSummary(query: StaffLedgerSummaryQueryDto): Promise<FinanceStaffLedgerSummaryWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const rawBranch = query.branchId?.trim();
    const branchId = rawBranch && rawBranch.toUpperCase() !== STAFF_LEDGER_LIMITS.ALL_SENTINEL ? rawBranch : undefined;
    if (branchId && !STAFF_LEDGER_PATTERNS.UUID.test(branchId)) {
      throw new StaffLedgerInvalidIdException();
    }

    const cacheKey = this.redisCache.buildKey(
      STAFF_LEDGER_CACHE_CONFIG.NAMESPACE,
      gymId,
      `summary:${branchId ?? 'ALL'}`,
    );

    try {
      const cached = await this.redisCache.get<FinanceStaffLedgerSummaryWire>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      if (branchId && !(await this.summaryRepo.existsActiveBranch(gymId, branchId))) {
        throw new StaffLedgerBranchNotFoundException();
      }
      const tz = await this.summaryRepo.getTenantTimezone(gymId);
      const periodMonth = resolveTenantPeriodMonth(new Date(), tz);
      const summary = mapSummaryRowToWire(
        await this.summaryRepo.getSummary(gymId, branchId, periodMonth),
        periodMonth,
      );
      await this.redisCache.set(cacheKey, summary, STAFF_LEDGER_CACHE_CONFIG.TTL_SECONDS);
      return summary;
    } catch (error) {
      if (error instanceof StaffLedgerInvalidIdException || error instanceof StaffLedgerBranchNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Staff ledger summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StaffLedgerQueryFailedException();
    }
  }

  /** Returns immutable staff ledger entries with exact per-currency BIGINT running balances. */
  async fetchStaffLedger(staffId: string, query: StaffLedgerListQueryDto): Promise<LedgerEntryWire[]> {
    if (!STAFF_LEDGER_PATTERNS.UUID.test(staffId)) throw new StaffLedgerInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const sortKey = query.sortKey ?? 'date';
    const sortDir = query.sortDir ?? 'asc';
    const cacheKey = this.redisCache.buildKey(
      STAFF_LEDGER_CACHE_CONFIG.NAMESPACE,
      gymId,
      `ledger:${staffId}:${sortKey}:${sortDir}`,
    );

    try {
      const cached = await this.redisCache.get<LedgerEntryWire[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      if (!(await this.ledgerRepo.existsActiveStaff(gymId, staffId))) {
        throw new StaffLedgerStaffNotFoundException();
      }
      const rows = await this.ledgerRepo.findEntriesByStaff(gymId, staffId);
      const withBalances = buildLedgerEntriesWithRunningBalance(rows);
      const sorted = sortLedgerEntries(withBalances, sortKey, sortDir);
      await this.redisCache.set(cacheKey, sorted, STAFF_LEDGER_CACHE_CONFIG.TTL_SECONDS);
      return sorted;
    } catch (error) {
      if (error instanceof StaffLedgerInvalidIdException || error instanceof StaffLedgerStaffNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Staff ledger query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StaffLedgerQueryFailedException();
    }
  }
}
