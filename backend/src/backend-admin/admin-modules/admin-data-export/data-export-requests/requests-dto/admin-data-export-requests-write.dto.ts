// RESPONSIBILITY: Validated body DTO for POST /api/v1/admin/data-export/requests (Rules 12, 46, 95, 110).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import {
  DATA_EXPORT_LIMITS,
  DATA_EXPORT_PATTERNS,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Body DTO accepting canonical SCREAMING_SNAKE_CASE values (and FE display aliases mapped in domain layer). */
export class CreateDataExportRequestDto {
  @ApiProperty({ example: 'MEMBERS', description: 'MEMBERS | PAYMENTS | ATTENDANCE | STAFF | FULL_REPORT' })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(32)
  dataType!: string;

  @ApiProperty({ example: 'CSV', description: 'CSV | XLSX | PDF' })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(24)
  format!: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional target branch UUID belonging to caller gym.' })
  @IsOptional() @Transform(trimStr) @IsString()
  branchId?: string;

  @ApiPropertyOptional({ example: 'All Gyms', description: 'Legacy display-only field (never overrides JWT gymId).' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(80)
  targetGym?: string;

  @ApiProperty({ example: '2026-10-01' })
  @Transform(trimStr) @IsString() @Matches(DATA_EXPORT_PATTERNS.ISO_DATE)
  fromDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  @Transform(trimStr) @IsString() @Matches(DATA_EXPORT_PATTERNS.ISO_DATE)
  toDate!: string;

  @ApiPropertyOptional({ maxLength: DATA_EXPORT_LIMITS.MAX_PRESET_LENGTH })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(DATA_EXPORT_LIMITS.MAX_PRESET_LENGTH)
  presetId?: string;
}
