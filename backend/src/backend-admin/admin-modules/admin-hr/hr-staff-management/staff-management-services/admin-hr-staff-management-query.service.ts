// RESPONSIBILITY: Read-only query service for paginated HR staff list and single detail (Rules 0G, 35, 53, 106).
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo -> AES decrypt+mask mapper.

import { Injectable, Logger, Optional } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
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
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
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

  /** Lists gym-scoped staff/trainer leave requests with optional status filter (IMP-0066). */
  async fetchStaffLeaves(status?: string): Promise<Array<{
    id: string; staffId: string; staffName: string; branchId: string | null;
    startDate: string; endDate: string; reason: string | null; status: string; createdAt: string;
  }>> {
    if (!this.tenantDbManager) return [];
    const gymId = this.tenantContext.getGymId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const cleanStatus = status?.trim().toUpperCase();
    const allowed = new Set(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']);
    const statusParam = cleanStatus && allowed.has(cleanStatus) ? cleanStatus : null;
    const rows = (await ds.query(
      `SELECT l."id", l."staff_id", s."full_name" AS "staff_name", l."branch_id",
              l."start_date", l."end_date", l."reason", l."status", l."created_at"
       FROM "trainer_leave_requests" l
       INNER JOIN "staff" s ON s."id" = l."staff_id" AND s."gym_id" = l."gym_id"
       WHERE l."gym_id" = $1::uuid
         AND l."deleted_at" IS NULL
         AND ($2::text IS NULL OR l."status"::text = $2)
       ORDER BY l."created_at" DESC`,
      [gymId, statusParam],
    )) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      staffId: String(r.staff_id),
      staffName: String(r.staff_name ?? ''),
      branchId: r.branch_id ? String(r.branch_id) : null,
      startDate: r.start_date instanceof Date ? r.start_date.toISOString().slice(0, 10) : String(r.start_date ?? ''),
      endDate: r.end_date instanceof Date ? r.end_date.toISOString().slice(0, 10) : String(r.end_date ?? ''),
      reason: r.reason ? String(r.reason) : null,
      status: String(r.status),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
    }));
  }
}
