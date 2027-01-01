// RESPONSIBILITY: Validates atomic lead-to-member conversion DTO using explicit Rule 109 minor units (Rules 3, 37, 46, 95, 109).
// FLOW: POST /api/v1/manager/inquiries/:id/convert -> ValidationPipe -> Orchestrator.convertLead().

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  INQUIRY_LIMITS,
  INQUIRY_PATTERNS,
  InquiryBillingCycle,
  InquiryLeadGender,
  InquiryPaymentMethod,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const normalizeOptionalEmail = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().toLowerCase();
  return trimmed.length === 0 ? undefined : trimmed;
};

const normalizeOptionalDigits = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const stripped = value.replace(/[\s-]/g, '');
  return stripped.length === 0 ? undefined : stripped;
};

const normalizeBillingCycle = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const up = value.trim().toUpperCase();
  const aliases: Record<string, string> = {
    MONTHLY: InquiryBillingCycle.ONE_MONTH,
    QUARTERLY: InquiryBillingCycle.THREE_MONTHS,
    HALF_YEARLY: InquiryBillingCycle.SIX_MONTHS,
    YEARLY: InquiryBillingCycle.TWELVE_MONTHS,
  };
  return aliases[up] ?? up;
};

/**
 * Request DTO for POST /api/v1/manager/inquiries/:id/convert.
 * Monetary fields use strict integer minor units + ISO-4217 currency (Rule 109).
 */
export class ConvertInquiryLeadDto {
  @ApiProperty({ example: 'Rahul Sharma' })
  @Transform(trimStr)
  @IsString()
  @MinLength(INQUIRY_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(INQUIRY_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiPropertyOptional({ example: 'rahul.s@example.com' })
  @Transform(normalizeOptionalEmail)
  @IsOptional()
  @IsEmail()
  @MaxLength(INQUIRY_LIMITS.MAX_EMAIL_LENGTH)
  email?: string;

  @ApiProperty({ example: '+919876543210' })
  @Transform(normalizeOptionalDigits)
  @IsString()
  @Matches(INQUIRY_PATTERNS.PHONE)
  phone!: string;

  @ApiPropertyOptional({ example: '12 MG Road, Bengaluru' })
  @Transform(trimStr)
  @IsOptional()
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_ADDRESS_LENGTH)
  address?: string;

  @ApiPropertyOptional({ description: 'Optional 12-digit Aadhaar encrypted at rest via AES-256-GCM (Rule 53).' })
  @Transform(normalizeOptionalDigits)
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.AADHAAR)
  aadhaar?: string;

  @ApiProperty({ enum: InquiryLeadGender })
  @IsEnum(InquiryLeadGender)
  gender!: InquiryLeadGender;

  @ApiProperty({ enum: InquiryBillingCycle })
  @Transform(normalizeBillingCycle)
  @IsEnum(InquiryBillingCycle)
  billingCycle!: InquiryBillingCycle;

  @ApiPropertyOptional({ description: 'Required only when billingCycle is CUSTOM.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(INQUIRY_LIMITS.MAX_CUSTOM_DAYS)
  customDays?: number;

  @ApiProperty({ description: 'Membership plan UUID owned by the authenticated gym.' })
  @IsUUID()
  planId!: string;

  @ApiProperty({ example: '2026-12-26' })
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  joinDate!: string;

  @ApiPropertyOptional({ example: '2027-01-26' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  expiryDate?: string;

  @ApiPropertyOptional({ description: 'Amount paid at conversion in integer minor units (e.g., 300000 for 3000.00 INR).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(INQUIRY_LIMITS.MAX_AMOUNT_MINOR)
  paidAmountMinor?: number;

  @ApiPropertyOptional({ example: 'INR', description: 'ISO-4217 3-letter uppercase currency code (Rule 109).' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @ApiPropertyOptional({ enum: InquiryPaymentMethod, default: InquiryPaymentMethod.CASH })
  @IsOptional()
  @IsEnum(InquiryPaymentMethod)
  paymentMethod?: InquiryPaymentMethod;

  @ApiPropertyOptional({ example: 'No known injuries.' })
  @Transform(trimStr)
  @IsOptional()
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_MEDICAL_LENGTH)
  medicalHistory?: string;
}
