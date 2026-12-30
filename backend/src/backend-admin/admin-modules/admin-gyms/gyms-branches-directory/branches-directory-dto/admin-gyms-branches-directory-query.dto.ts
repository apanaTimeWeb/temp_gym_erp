// RESPONSIBILITY: Validates incoming query parameters for branch list and detail GET endpoints (Rules 3, 17, 37, 92, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe -> AdminGymsBranchesDirectoryQueryDto -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchStatusFilter,
  BranchTimeRange,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function normalizeEmptyToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Validated query DTO for `GET /api/v1/admin/branches/fetchBranches` and `GET /api/v1/admin/branches/:branchId`.
 * Rejects unknown properties globally via ValidationPipe (`whitelist: true, forbidNonWhitelisted: true`, Rule 37).
 */
export class AdminGymsBranchesDirectoryQueryDto {
  /** Aggregation window selector matching the frontend range dropdown contract. */
  @ApiPropertyOptional({
    enum: BranchTimeRange,
    default: BranchTimeRange.MONTHLY,
    description: 'Reporting window for branch revenue and expense aggregates.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeEmptyToUndefined(value))
  @IsEnum(BranchTimeRange)
  range?: BranchTimeRange = BranchTimeRange.MONTHLY;

  /** Inclusive start date (YYYY-MM-DD, tenant business timezone); required when range=custom. */
  @ApiPropertyOptional({
    example: '2026-09-01',
    description: 'Inclusive custom start date (YYYY-MM-DD). Required when range=custom.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeEmptyToUndefined(value))
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  startDate?: string;

  /** Inclusive end date (YYYY-MM-DD, tenant business timezone); required when range=custom. */
  @ApiPropertyOptional({
    example: '2026-09-30',
    description: 'Inclusive custom end date (YYYY-MM-DD). Required when range=custom.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeEmptyToUndefined(value))
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  endDate?: string;

  /** Optional server-side case-insensitive search term across branch name, city, state, and code (Rule 17). */
  @ApiPropertyOptional({
    maxLength: BRANCH_DIRECTORY_LIMITS.MAX_SEARCH_LENGTH,
    description: 'Case-insensitive search matching branch name, city, state, or code.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeEmptyToUndefined(value))
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  /** Optional canonical status filter (Rule 95 SCREAMING_SNAKE_CASE). */
  @ApiPropertyOptional({
    enum: BranchStatusFilter,
    default: BranchStatusFilter.ALL,
    description: 'Filter branches by operational status (ALL, ACTIVE, INACTIVE).',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim().toUpperCase() : undefined,
  )
  @IsEnum(BranchStatusFilter)
  status?: BranchStatusFilter = BranchStatusFilter.ALL;

  /** Universal RAG-ready projection toggle (Rule 117). */
  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Response format selector (json envelope or markdown RAG projection).',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';

  /** Optional consumer caller tag passed by sibling Admin reference pickers (members, reports, hr). */
  @ApiPropertyOptional({
    enum: ['members', 'reports', 'hr'],
    description: 'Optional consumer hint passed by Admin reference selectors.',
  })
  @IsOptional()
  @Transform(({ value }) => normalizeEmptyToUndefined(value))
  @IsIn(['members', 'reports', 'hr'])
  consumer?: 'members' | 'reports' | 'hr';
}
