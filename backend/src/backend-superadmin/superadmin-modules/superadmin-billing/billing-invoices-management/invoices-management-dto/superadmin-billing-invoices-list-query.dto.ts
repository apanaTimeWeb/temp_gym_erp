// RESPONSIBILITY: Validates query parameters for GET /invoices and GET /invoices/export (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe(transform, whitelist, forbidNonWhitelisted) -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  INVOICE_DATE_RANGES,
  INVOICE_WIRE_STATUSES,
  SUPERADMIN_INVOICES_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

import type {
  InvoiceDateRangePreset,
  InvoiceWireStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Normalizes empty/whitespace optional query strings to undefined. */
function trimOptionalQuery(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Shared filter query DTO for invoice listing and CSV export endpoints. */
export class SuperadminInvoicesListQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: SUPERADMIN_INVOICES_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = SUPERADMIN_INVOICES_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_INVOICES_LIMITS.MAX_LIMIT,
    default: SUPERADMIN_INVOICES_LIMITS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_INVOICES_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_INVOICES_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Search by tenant name, invoice number, or UUID',
  })
  @IsOptional()
  @Transform(({ value }) => trimOptionalQuery(value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: INVOICE_WIRE_STATUSES })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = trimOptionalQuery(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(INVOICE_WIRE_STATUSES)
  status?: InvoiceWireStatusFilter;

  @ApiPropertyOptional({ enum: INVOICE_DATE_RANGES })
  @IsOptional()
  @Transform(({ value }) => trimOptionalQuery(value))
  @IsIn(INVOICE_DATE_RANGES)
  range?: InvoiceDateRangePreset;

  @ApiPropertyOptional({ example: '2026-09-01' })
  @IsOptional()
  @Transform(({ value }) => trimOptionalQuery(value))
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'startDate must use YYYY-MM-DD format.' })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-09-30' })
  @IsOptional()
  @Transform(({ value }) => trimOptionalQuery(value))
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'endDate must use YYYY-MM-DD format.' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = trimOptionalQuery(value);
    return typeof cleaned === 'string' ? cleaned.toLowerCase() : cleaned;
  })
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
