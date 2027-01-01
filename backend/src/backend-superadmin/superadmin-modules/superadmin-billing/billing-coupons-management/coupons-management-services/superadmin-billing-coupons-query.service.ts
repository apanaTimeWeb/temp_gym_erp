// RESPONSIBILITY: Coordinates paginated coupon list reads and redemption history queries (Rules 12, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import {
  COUPON_LIMITS,
  SUPERADMIN_COUPONS_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';
import { isRealIsoCalendarDate } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-domain/superadmin-billing-coupons-management.domain';
import {
  SuperadminCouponInvalidPayloadException,
  SuperadminCouponNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import { SuperadminBillingCouponsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-mappers/superadmin-billing-coupons-management.mapper';
import { SuperadminBillingCouponsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-read.repository';

import type { SuperadminCouponsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-list-query.dto';
import type {
  CouponRedemptionWireItem,
  CouponWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read-only query service for coupons list and redemption history. */
@Injectable()
export class SuperadminBillingCouponsQueryService {
  constructor(private readonly readRepo: SuperadminBillingCouponsReadRepository) {}

  /** Fetches filtered paginated coupon rows with canonical PaginationMeta. */
  async listCoupons(query: SuperadminCouponsListQueryDto): Promise<{
    data: CouponWireItem[];
    meta: PaginationMeta;
    message: string;
  }> {
    if (query.startDate && !isRealIsoCalendarDate(query.startDate)) {
      throw new SuperadminCouponInvalidPayloadException('Invalid startDate calendar value.');
    }
    if (query.endDate && !isRealIsoCalendarDate(query.endDate)) {
      throw new SuperadminCouponInvalidPayloadException('Invalid endDate calendar value.');
    }
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new SuperadminCouponInvalidPayloadException('startDate cannot be after endDate.');
    }

    const page = query.page ?? COUPON_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? COUPON_LIMITS.DEFAULT_LIMIT;
    const status = query.status ?? query.statusFilter ?? 'ALL';

    const result = await this.readRepo.findPage({
      page,
      limit,
      status,
      kpi: query.kpi ?? 'ALL',
      search: query.search && query.search.length > 0 ? query.search : undefined,
      startDate: query.startDate,
      endDate: query.endDate,
    });

    const data = result.rows.map((row) =>
      SuperadminBillingCouponsMapper.toWire(SuperadminBillingCouponsMapper.toDomain(row)),
    );
    return {
      data,
      meta: buildPaginationMeta(result.total, page, limit),
      message: SUPERADMIN_COUPONS_MESSAGES.LIST_LOADED,
    };
  }

  /** Fetches immutable redemption rows for one coupon ID (404 when coupon ID does not exist). */
  async listRedemptions(couponId: string): Promise<CouponRedemptionWireItem[]> {
    const exists = await this.readRepo.existsById(couponId);
    if (!exists) throw new SuperadminCouponNotFoundException();
    const rows = await this.readRepo.findRedemptions(couponId);
    return rows.map((row) => SuperadminBillingCouponsMapper.redemptionToWire(row));
  }
}
