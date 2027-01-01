// RESPONSIBILITY: Strict query, pagination, sort, and bulk-deactivate DTOs for hr-staff-management (Rules 37, 98, 117).
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryService / Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  HR_STAFF_LIMITS,
  STAFF_SORT_COLUMN_MAP,
  type StaffSortKey,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';

const SORT_KEYS = Object.keys(STAFF_SORT_COLUMN_MAP) as StaffSortKey[];

function toPositiveInt(value: unknown, fallback: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  return Number.isInteger(num) ? num : Number.NaN;
}

/** Query DTO supporting search, filters, allowlisted sort, bounded pagination, and `?format=rag`. */
export class AdminHrStaffListQueryDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional() @IsString() @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional() @IsString() @MaxLength(40)
  role?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120)
  branch?: string;

  @ApiPropertyOptional({ description: "'all' or branch UUID." })
  @IsOptional() @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'name' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: StaffSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: 'asc' | 'desc';

  @ApiPropertyOptional({ default: HR_STAFF_LIMITS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Transform(({ value }) => toPositiveInt(value, HR_STAFF_LIMITS.DEFAULT_PAGE))
  @IsInt() @Min(1) @Max(100_000)
  page?: number;

  @ApiPropertyOptional({ default: HR_STAFF_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: HR_STAFF_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Transform(({ value }) => toPositiveInt(value, HR_STAFF_LIMITS.DEFAULT_LIMIT))
  @IsInt() @Min(1) @Max(HR_STAFF_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO supporting universal `?format=rag` on detail read endpoint. */
export class AdminHrStaffDetailQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Strict payload DTO for POST /api/v1/admin/hr/staff/bulk-deactivate (max 100 unique UUIDs). */
export class BulkDeactivateStaffDto {
  @ApiProperty({ type: [String], description: '1-100 unique staff UUIDs scoped to the caller gym.' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(HR_STAFF_LIMITS.MAX_BULK_DEACTIVATE)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  ids!: string[];
}
