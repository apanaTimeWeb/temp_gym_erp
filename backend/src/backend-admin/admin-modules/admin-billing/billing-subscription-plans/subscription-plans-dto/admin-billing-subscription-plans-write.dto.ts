// RESPONSIBILITY: Validated body DTO for POST /api/v1/admin/subscriptions/upgradePlan (Rules 12, 46).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { SUB_PLANS_LIMITS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpgradeSubscriptionPlanDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(40)
  planId!: string;

  @ApiPropertyOptional({ maxLength: SUB_PLANS_LIMITS.MAX_NOTE_LENGTH })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(SUB_PLANS_LIMITS.MAX_NOTE_LENGTH)
  note?: string;
}
