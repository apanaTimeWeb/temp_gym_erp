// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/reports/attendance and /branch-references (Rules 12, 46, 117).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { ATTENDANCE_REPORTS_PATTERNS } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-constants/admin-attendance-reports.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class AttendanceReportQueryDto {
  @ApiProperty({ example: '2026-10-01' })
  @Transform(trimStr) @IsString() @Matches(ATTENDANCE_REPORTS_PATTERNS.ISO_DATE)
  from!: string;

  @ApiProperty({ example: '2026-10-31' })
  @Transform(trimStr) @IsString() @Matches(ATTENDANCE_REPORTS_PATTERNS.ISO_DATE)
  to!: string;

  @ApiPropertyOptional({ description: 'Optional branch UUID or all' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AttendanceReportBranchRefsQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
