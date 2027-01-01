// RESPONSIBILITY: Validates partial update DTO for CRM inquiries (Rules 3, 37, 46, 95).
// FLOW: PATCH /api/v1/manager/inquiries/:id -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsEnum,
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
import { InquiryFollowUpLogDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-write.dto';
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

/** Request payload for PATCH /api/v1/manager/inquiries/:id (partial update). */
export class UpdateInquiryDto {
  @ApiPropertyOptional({ example: 'Rahul Sharma' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MinLength(INQUIRY_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(INQUIRY_LIMITS.MAX_NAME_LENGTH)
  name?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @Transform(normalizePhone)
  @IsOptional()
  @IsString()
  @Matches(INQUIRY_PATTERNS.PHONE)
  phone?: string;

  @ApiPropertyOptional({ example: 'rahul.s@example.com' })
  @Transform(normalizeOptionalEmail)
  @IsOptional()
  @IsEmail()
  @MaxLength(INQUIRY_LIMITS.MAX_EMAIL_LENGTH)
  email?: string;

  @ApiPropertyOptional({ example: 'Yoga Class' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MinLength(INQUIRY_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(INQUIRY_LIMITS.MAX_INTEREST_LENGTH)
  interest?: string;

  @ApiPropertyOptional({ enum: InquiryStatus })
  @IsOptional()
  @IsEnum(InquiryStatus)
  status?: InquiryStatus;

  @ApiPropertyOptional({ example: 'Referral' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_SOURCE_LENGTH)
  source?: string;

  @ApiPropertyOptional({ example: 'Confirmed trial slot.' })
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
