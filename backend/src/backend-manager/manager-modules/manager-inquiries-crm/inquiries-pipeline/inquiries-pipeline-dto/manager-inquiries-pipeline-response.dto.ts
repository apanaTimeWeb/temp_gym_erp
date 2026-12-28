// RESPONSIBILITY: Defines OpenAPI response DTO schemas matching frontend inquiries_pipeline contracts 1:1 (Rules 12, 82A, 116).
// FLOW: Swagger/MCP discovery & controller @ApiResponse typing.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

/** Follow-up log item schema. */
export class InquiryFollowUpLogResponseDto {
  @ApiProperty({ example: '2026-12-26T10:30:00.000Z' })
  date!: string;

  @ApiProperty({ example: 'Called lead, requested evening trial.' })
  note!: string;
}

/** Single inquiry wire DTO matching frontend `inquirySchema`. */
export class InquiryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Rahul Sharma' })
  name!: string;

  @ApiProperty({ example: '+919876543210' })
  phone!: string;

  @ApiPropertyOptional({ example: 'rahul.s@example.com' })
  email?: string;

  @ApiProperty({ example: 'Personal Training' })
  interest!: string;

  @ApiProperty({ enum: InquiryStatus })
  status!: InquiryStatus;

  @ApiPropertyOptional({ example: 'Walk-in' })
  source?: string;

  @ApiPropertyOptional({ example: 'Interested in weight-loss program.' })
  notes?: string;

  @ApiPropertyOptional({ example: '2026-12-30' })
  followUpDate?: string;

  @ApiProperty({ example: '2026-12-26T08:00:00.000Z' })
  createdAt!: string;

  @ApiPropertyOptional({ type: [InquiryFollowUpLogResponseDto] })
  followUpLogs?: InquiryFollowUpLogResponseDto[];

  @ApiPropertyOptional({ format: 'uuid' })
  convertedMemberId?: string;
}

/** Paginated inquiries payload DTO. */
export class InquiryListDataResponseDto {
  @ApiProperty({ type: [InquiryResponseDto] })
  inquiries!: InquiryResponseDto[];

  @ApiProperty({ example: 45 })
  total!: number;
}

/** KPI counters payload DTO matching frontend `inquiryStatsSchema`. */
export class InquiryStatsResponseDto {
  @ApiProperty({ example: 45 })
  total!: number;

  @ApiProperty({ example: 12 })
  new!: number;

  @ApiProperty({ example: 18 })
  followUp!: number;

  @ApiProperty({ example: 10 })
  converted!: number;

  @ApiProperty({ example: 5 })
  lost!: number;
}

/** Plan option lookup item DTO. */
export class InquiryPlanOptionResponseDto {
  @ApiProperty({ example: 'Gold Annual' })
  name!: string;
}

/** Plan pricing snapshot DTO in integer minor units (Rule 109). */
export class InquiryPlanSnapshotResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Gold Annual' })
  name!: string;

  @ApiProperty({ example: 250000 })
  price1Month!: number;

  @ApiProperty({ example: 650000 })
  price3Month!: number;

  @ApiProperty({ example: 1200000 })
  price6Month!: number;

  @ApiProperty({ example: 2200000 })
  price12Month!: number;

  @ApiPropertyOptional({ example: 50000 })
  priceCustom?: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;
}

/** Convert-lead response payload DTO. */
export class InquiryConvertResponseDto {
  @ApiProperty({ format: 'uuid' })
  memberId!: string;
}

/** Soft-delete response payload DTO. */
export class InquiryDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
