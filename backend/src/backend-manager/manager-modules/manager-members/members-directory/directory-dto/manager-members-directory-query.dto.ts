// RESPONSIBILITY: Validates query params for GET /api/v1/manager/members (+ /export, /stats, /:id) (Rules 12, 37, 117).
// FLOW: HTTP query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_MEMBERS_LIMITS,
  MANAGER_MEMBERS_SORT_COLUMNS,
  MANAGER_MEMBER_FE_STATUSES,
  type ManagerMemberFeStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const emptyToUndefined = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const normalizeAllFilter = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  return upper === '' || upper === 'ALL' ? undefined : upper;
};

/** Format-only query DTO supporting `?format=rag`. */
export class MembersFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Filtered, sorted, paginated member list & export query DTO. */
export class MembersListQueryDto extends MembersFormatQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_LIMITS.SEARCH_MAX })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: MANAGER_MEMBER_FE_STATUSES })
  @Transform(normalizeAllFilter)
  @IsOptional()
  @IsIn(MANAGER_MEMBER_FE_STATUSES)
  status?: ManagerMemberFeStatus;

  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE', 'OTHER'] })
  @Transform(normalizeAllFilter)
  @IsOptional()
  @IsIn(['MALE', 'FEMALE', 'OTHER'])
  gender?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' && value.trim().toUpperCase() !== 'ALL' && value.trim() !== '' ? value.trim() : undefined))
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  expiryFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  expiryTo?: string;

  @ApiPropertyOptional({ enum: Object.keys(MANAGER_MEMBERS_SORT_COLUMNS), default: 'name' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(Object.keys(MANAGER_MEMBERS_SORT_COLUMNS))
  sortBy?: string = 'name';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : 'asc'))
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';

  @ApiPropertyOptional({ default: MANAGER_MEMBERS_LIMITS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = MANAGER_MEMBERS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: MANAGER_MEMBERS_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: MANAGER_MEMBERS_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_LIMIT)
  limit?: number = MANAGER_MEMBERS_LIMITS.DEFAULT_LIMIT;
}
