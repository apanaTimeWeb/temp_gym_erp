// RESPONSIBILITY: Query DTOs for referrals list pagination, search, status filter, and ?format=rag support (Rules 12, 67, 117).
// FLOW: Global ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { REFERRAL_LIMITS } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import { ReferralStatus } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

/** Filterable list query DTO extending shared PaginationQueryDto (`?format=json|rag`). */
export class ManagerReferralsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by referrer name, member code, referee name, or phone.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(REFERRAL_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: ReferralStatus, description: 'Optional referral lifecycle status filter.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim().toUpperCase() === 'ALL'
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value,
  )
  @IsEnum(ReferralStatus)
  status?: ReferralStatus;
}

/** Optional format-only query DTO for KPI and single-resource GET endpoints (`?format=json|rag`). */
export class ManagerReferralsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
