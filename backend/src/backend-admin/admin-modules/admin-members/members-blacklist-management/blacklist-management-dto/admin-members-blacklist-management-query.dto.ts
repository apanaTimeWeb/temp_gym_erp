// RESPONSIBILITY: Validated query DTOs for blacklist list and KPI GET endpoints (Rules 12, 46, 94, 95).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  BLACKLIST_LIMITS,
  BLACKLIST_SORT_COLUMN_MAP,
  BlacklistScopeFilter,
  type BlacklistSortDirection,
  type BlacklistSortKey,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';

const SORT_KEYS = Object.keys(BLACKLIST_SORT_COLUMN_MAP) as BlacklistSortKey[];

function trimOptional({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function parseOptionalBool({ value }: { value: unknown }): unknown {
  if (value === undefined || value === '' || value === 'all') return undefined;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

/** Query DTO for `GET /api/v1/admin/blacklist`. Note: `gymId` is strictly a branch filter alias inside JWT tenant. */
export class AdminBlacklistListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: BLACKLIST_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(BLACKLIST_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: BLACKLIST_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(BLACKLIST_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ maxLength: BLACKLIST_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(BLACKLIST_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: BlacklistScopeFilter })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim().toUpperCase() : value,
  )
  @IsEnum(BlacklistScopeFilter)
  scope?: BlacklistScopeFilter;

  @ApiPropertyOptional({ description: 'Optional branch UUID filter (or "all").' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({
    description: 'Legacy FE branch filter alias (NEVER overrides verified JWT tenant gymId).',
  })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(64)
  gymId?: string;

  @ApiPropertyOptional({ description: 'Filter by active blacklist status.' })
  @IsOptional()
  @Transform(parseOptionalBool)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'blacklistedAt' })
  @IsOptional()
  @IsIn(SORT_KEYS)
  sortKey?: BlacklistSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: BlacklistSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/blacklist/kpis`. */
export class AdminBlacklistKpisQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
