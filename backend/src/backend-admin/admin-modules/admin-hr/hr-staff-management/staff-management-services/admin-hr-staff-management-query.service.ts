// RESPONSIBILITY: Read-only query service for paginated HR staff list and single detail (Rules 0G, 35, 53, 106).
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo -> AES decrypt+mask mapper.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HR_STAFF_CACHE_CONFIG,
  HR_STAFF_LIMITS,
  HR_STAFF_PATTERNS,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import {
  HrStaffInvalidIdException,
  HrStaffNotFoundException,
  HrStaffQueryFailedException,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import { mapStaffRowToWire } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-mappers/admin-hr-staff-management.mapper';
import { AdminHrStaffManagementReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/admin-hr-staff-management-read.repository';

import type { AdminHrStaffListQueryDto } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-query.dto';
import type {
  StaffListResult,
  StaffWire,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';

/** Fail-closed query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminHrStaffManagementQueryService {
  private readonly logger = new Logger(AdminHrStaffManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminHrStaffManagementReadRepository,
    private readonly encryption: AesEncryptionService,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Loads paginated, filtered, sorted staff list with masked PII and PaginationMeta. */
  async fetchStaff(query: AdminHrStaffListQueryDto): Promise<StaffListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? HR_STAFF_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? HR_STAFF_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'name';
    const sortDir = query.sortDir ?? 'asc';
    const cacheId = `${HR_STAFF_CACHE_CONFIG.KEY_LIST_PREFIX}:${page}:${limit}:${sortKey}:${sortDir}:${query.search ?? ''}:${query.role ?? ''}:${query.branch ?? ''}:${query.branchId ?? ''}`;
    const cacheKey = this.redisCache.buildKey(HR_STAFF_CACHE_CONFIG.NAMESPACE, gymId, cacheId);

    try {
      const cached = await this.redisCache.get<StaffListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return cached.value;
      }

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        search: query.search,
        role: query.role,
        branch: query.branch,
        branchId: query.branchId,
        sortKey,
        sortDir,
        page,
        limit,
      });

      const staff = rows.map((row) => mapStaffRowToWire(row, (c) => this.encryption.decrypt(c)));
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const result: StaffListResult = {
        data: { staff, total },
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        message: 'Staff directory loaded successfully.',
      };
      await this.redisCache.set(cacheKey, result, HR_STAFF_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Staff list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new HrStaffQueryFailedException();
    }
  }

  /** Loads one masked staff record scoped to gymId (400 invalid UUID, 404 missing/cross-tenant). */
  async fetchStaffById(staffId: string): Promise<StaffWire> {
    if (!HR_STAFF_PATTERNS.UUID.test(staffId)) {
      throw new HrStaffInvalidIdException();
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.readRepo.findById(gymId, staffId);
      if (!row) {
        throw new HrStaffNotFoundException();
      }
      return mapStaffRowToWire(row, (c) => this.encryption.decrypt(c));
    } catch (error) {
      if (error instanceof HrStaffNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Staff detail query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new HrStaffQueryFailedException();
    }
  }
}
