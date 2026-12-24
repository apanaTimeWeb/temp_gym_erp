// RESPONSIBILITY: Validated query DTOs for members-directory list, summary, export, and detail GET endpoints (Rules 12, 46, 94, 95).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  MEMBERS_DIR_LIMITS,
  MEMBERS_DIR_PATTERNS,
  MEMBER_SORT_COLUMN_MAP,
  MemberExpiryFilter,
  MemberGenderFilter,
  MemberStatusFilter,
  type MemberSortKey,
  type SortDirection,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';

const SORT_KEYS = Object.keys(MEMBER_SORT_COLUMN_MAP) as MemberSortKey[];

function trimOptionalString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Shared filter query fields for both list and CSV export endpoints (DRY within same submodule). */
export class AdminMembersFilterQueryDto {
  @ApiPropertyOptional({ maxLength: MEMBERS_DIR_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(MEMBERS_DIR_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: MemberStatusFilter })
  @IsOptional()
  @IsEnum(MemberStatusFilter)
  status?: MemberStatusFilter;

  @ApiPropertyOptional({ description: 'Branch UUID or literal "all".' })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: MemberExpiryFilter })
  @IsOptional()
  @IsEnum(MemberExpiryFilter)
  expiryFilter?: MemberExpiryFilter;

  @ApiPropertyOptional({ example: '2026-01-01', description: 'Inclusive civil ISO date (YYYY-MM-DD).' })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @Matches(MEMBERS_DIR_PATTERNS.CIVIL_DATE)
  expiryFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Inclusive civil ISO date (YYYY-MM-DD).' })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @Matches(MEMBERS_DIR_PATTERNS.CIVIL_DATE)
  expiryTo?: string;

  @ApiPropertyOptional({ enum: MemberGenderFilter })
  @IsOptional()
  @IsEnum(MemberGenderFilter)
  gender?: MemberGenderFilter;

  @ApiPropertyOptional({ maxLength: MEMBERS_DIR_LIMITS.MAX_PLAN_LENGTH, description: 'Plan name or code filter.' })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(MEMBERS_DIR_LIMITS.MAX_PLAN_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], description: 'Rule 117 RAG projection selector.' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/members/list` including bounded pagination & allowlisted sorting. */
export class AdminMembersListQueryDto extends AdminMembersFilterQueryDto {
  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'name' })
  @IsOptional()
  @IsIn(SORT_KEYS)
  sortKey?: MemberSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: SortDirection;

  @ApiPropertyOptional({ minimum: 1, maximum: MEMBERS_DIR_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MEMBERS_DIR_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: MEMBERS_DIR_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MEMBERS_DIR_LIMITS.MAX_LIMIT)
  limit?: number;
}

/** Query DTO for `GET /api/v1/admin/members/summary`. */
export class AdminMembersSummaryQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID or literal "all".' })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/members/:id`. */
export class AdminMembersDetailQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
