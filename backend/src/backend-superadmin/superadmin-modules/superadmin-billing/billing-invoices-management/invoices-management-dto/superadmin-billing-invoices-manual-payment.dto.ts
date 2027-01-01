// RESPONSIBILITY: Validates POST /invoices/manual-payment body matching FE CreateManualPaymentDtoSchema 1:1 (Rules 10, 46, 109, 124).
// FLOW: HTTP Body (major units from UI form) -> GlobalValidationPipe -> Orchestrator -> exact BigInt minor-unit conversion.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  INVOICE_PAYMENT_METHODS,
  SUPERADMIN_INVOICES_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

import type { InvoicePaymentMethod } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

const ISO_CURRENCY_REGEX = /^[A-Z]{3}$/;
const PAYMENT_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/;

/** Trims/sanitizes optional text fields and collapses blank form inputs to undefined. */
function normalizeOptionalText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Manual payment request DTO — accepts major currency units (converted losslessly to BIGINT minor units server-side). */
export class SuperadminManualPaymentDto {
  @ApiProperty({ format: 'uuid', description: 'Owning platform_gyms UUID' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsUUID()
  gymId!: string;

  @ApiProperty({
    example: 4999.5,
    description: 'Positive major-unit amount (converted to minor units server-side)',
  })
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 3 })
  @IsPositive()
  amount!: number;

  @ApiProperty({ example: 'Pro', maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  planName!: string;

  @ApiPropertyOptional({ example: 'INR', default: SUPERADMIN_INVOICES_LIMITS.DEFAULT_CURRENCY })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = normalizeOptionalText(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsString()
  @Matches(ISO_CURRENCY_REGEX, { message: 'currency must be a 3-letter uppercase ISO-4217 code.' })
  currency?: string;

  @ApiPropertyOptional({ enum: INVOICE_PAYMENT_METHODS })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = normalizeOptionalText(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(INVOICE_PAYMENT_METHODS)
  paymentMethod?: InvoicePaymentMethod;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalText(value))
  @IsString()
  @MaxLength(100)
  referenceNumber?: string;

  @ApiPropertyOptional({ example: '2026-12-23' })
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalText(value))
  @IsString()
  @Matches(PAYMENT_DATE_REGEX, {
    message: 'paymentDate must be an ISO YYYY-MM-DD or date-time string.',
  })
  paymentDate?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalText(value))
  @IsString()
  @MaxLength(500)
  notes?: string;
}
