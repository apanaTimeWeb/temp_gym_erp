// RESPONSIBILITY: Validates preserved POST /api/v1/manager/reports/export payload (fails closed 409 CONTRACT_CONFLICT).
// FLOW: POST /api/v1/manager/reports/export -> GlobalValidationPipe -> CommandController -> 409.

import { ApiProperty } from '@nestjs/swagger';

import { IsIn, IsString, Matches, MaxLength } from 'class-validator';

import {
  REPORTS_EXPORT_DATA_TYPES,
  REPORTS_EXPORT_FORMATS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Preserved export request DTO matching FE ReportExportRequest 1:1. */
export class CreateManagerReportExportDto {
  @ApiProperty({ enum: REPORTS_EXPORT_DATA_TYPES })
  @IsIn(REPORTS_EXPORT_DATA_TYPES)
  dataType!: (typeof REPORTS_EXPORT_DATA_TYPES)[number];

  @ApiProperty({ enum: REPORTS_EXPORT_FORMATS })
  @IsIn(REPORTS_EXPORT_FORMATS)
  format!: (typeof REPORTS_EXPORT_FORMATS)[number];

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  targetGym!: string;

  @ApiProperty({ example: '2026-12-01' })
  @Matches(DATE_ONLY_REGEX)
  fromDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  @Matches(DATE_ONLY_REGEX)
  toDate!: string;
}
