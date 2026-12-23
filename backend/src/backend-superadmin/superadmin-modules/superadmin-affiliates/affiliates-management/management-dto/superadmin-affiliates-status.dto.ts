// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/affiliates/:id/status payload (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> SuperadminAffiliateStatusDto -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn } from 'class-validator';

import {
  AFFILIATE_WIRE_STATUSES,
  type AffiliateWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

const trimUpper = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Status toggle DTO matching PATCH /superadmin/affiliates/:id/status. */
export class SuperadminAffiliateStatusDto {
  @ApiProperty({ enum: AFFILIATE_WIRE_STATUSES })
  @Transform(trimUpper)
  @IsIn(AFFILIATE_WIRE_STATUSES)
  status!: AffiliateWireStatus;
}
