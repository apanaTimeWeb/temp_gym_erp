// RESPONSIBILITY: Validates create DTO and nested follow-up log DTO for CRM inquiries (Rules 3, 37, 46, 95).
// FLOW: POST /api/v1/manager/inquiries -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import {
  INQUIRY_LIMITS,
  INQUIRY_PATTERNS,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const normalizeOptionalEmail = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().toLowerCase();
  return trimmed.length === 0 ? undefined : trimmed;
};

const normalizePhone = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '') : value;

/** Nested follow-up log entry DTO. */
export class InquiryFollowUpLogDto {
  @ApiProperty({ example: '2026-12-26T10:30:00.000Z' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  date!: string;

  @ApiProperty({ example: 'Called lead and scheduled evening visit.' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(INQUIRY_LIMITS.MAX_NOTES_LENGTH)
  note!: string;
}

/** Request payload for POST /api/v1/manager/inquiries. */
export class CreateInquiryDto {
  @ApiProperty({ example: 'Rahul Sharma' })
  @Transform(trimString)
  @IsString()
  @MinLength(INQUIRY_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(INQUIRY_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiProperty({ example: '+919876543210' })
  @Transform(normalizePhone)
  @IsString()
  @Matches(INQUIRY_PATTERNS.PHONE)
  phone!: string;

  @ApiPropertyOptional({ example: 'rahul.s@example.com' })
  @Transform(normalizeOptionalEmail)
  @IsOptional()
  @IsEmail()
  @MaxLength(INQUIRY_LIMITS.MAX_EMAIL_LENGTH)
  email?: string;

  @ApiProperty({ example: 'Personal Training' })
  @Transform(trimString)
  @IsString()
  @MinLength(INQUIRY_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(INQUIRY_LIMITS.MAX_INTEREST_LENGTH)
  interest!: string;

  @ApiPropertyOptional({ enum: InquiryStatus, default: InquiryStatus.NEW })
  @IsOptional()
  @IsEnum(InquiryStatus)
  status?: InquiryStatus;

  @ApiPropertyOptional({ example: 'Walk-in' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_SOURCE_LENGTH)
  source?: string;

  @ApiPropertyOptional({ example: 'Interested in weight-loss coaching.' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_NOTES_LENGTH)
  notes?: string;

  @ApiPropertyOptional({ example: '2026-12-30' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  followUpDate?: string;

  @ApiPropertyOptional({ type: [InquiryFollowUpLogDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(INQUIRY_LIMITS.MAX_FOLLOW_UP_LOGS)
  @ValidateNested({ each: true })
  @Type(() => InquiryFollowUpLogDto)
  followUpLogs?: InquiryFollowUpLogDto[];
}
