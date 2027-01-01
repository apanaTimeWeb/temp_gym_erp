// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/saas-billing/coupons/:id/status payload (Rules 3, 28, 37).
// FLOW: HTTP PATCH -> GlobalValidationPipe -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn } from 'class-validator';

import {
  COUPON_TOGGLE_STATUSES,
  type CouponToggleStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

/** Status toggle DTO accepting strictly ACTIVE or INACTIVE (INACTIVE maps to DB DISABLED). */
export class SuperadminCouponStatusDto {
  @ApiProperty({ enum: COUPON_TOGGLE_STATUSES })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(COUPON_TOGGLE_STATUSES)
  status!: CouponToggleStatus;
}
