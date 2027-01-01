// RESPONSIBILITY: Validated query DTOs for staff-directory GET routes (Rules 10, 67, 82A).
// FLOW: ValidationPipe -> QueryController -> QueryService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  STAFF_DIR_LIMITS,
  STAFF_DIR_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';

export class ListStaffQueryDto {
  @ApiPropertyOptional({ maxLength: STAFF_DIR_LIMITS.MAX_SEARCH_LEN })
  @IsOptional() @IsString() @MaxLength(STAFF_DIR_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional() @IsString() @MaxLength(40)
  role?: string;

  @ApiPropertyOptional({ default: STAFF_DIR_LIMITS.DEFAULT_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: STAFF_DIR_LIMITS.DEFAULT_LIMIT, maximum: STAFF_DIR_LIMITS.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(STAFF_DIR_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class StaffFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class StaffAttendanceQueryDto {
  @ApiProperty({ example: '2026-12' })
  @IsString() @Matches(STAFF_DIR_PATTERNS.MONTH)
  month!: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
