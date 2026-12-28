// RESPONSIBILITY: Validates query params for finance payments, member payments, summary, and export (Rules 12, 37, 117).
// FLOW: HTTP query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  FINANCE_FE_PAYMENT_METHODS,
  FINANCE_FE_PAYMENT_STATUSES,
  FINANCE_RANGE_PRESETS,
  MANAGER_FINANCE_LIMITS,
  type FinanceFePaymentMethod,
  type FinanceFePaymentStatus,
  type FinanceRangePreset,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const emptyToUndefined = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const normalizeStatus = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  return upper === '' || upper === 'ALL' ? undefined : upper;
};

const normalizeMethod = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (trimmed === '' || trimmed.toUpperCase() === 'ALL') return undefined;
  return trimmed;
};

/** Format-only query DTO for GET /payments/member/:memberId. */
export class FinanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Date range query DTO for GET /api/v1/manager/finance/summary. */
export class FinanceSummaryQueryDto extends FinanceFormatQueryDto {
  @ApiPropertyOptional({ enum: FINANCE_RANGE_PRESETS, default: 'all' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(FINANCE_RANGE_PRESETS)
  range?: FinanceRangePreset = 'all';

  @ApiPropertyOptional({ example: '2026-12-01' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  endDate?: string;
}

/** Paginated filter query DTO for GET /api/v1/manager/finance/payments. */
export class FinancePaymentsQueryDto extends FinanceSummaryQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_FINANCE_LIMITS.SEARCH_MAX })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINANCE_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: FINANCE_FE_PAYMENT_STATUSES })
  @Transform(normalizeStatus)
  @IsOptional()
  @IsIn(FINANCE_FE_PAYMENT_STATUSES)
  status?: FinanceFePaymentStatus;

  @ApiPropertyOptional({ enum: FINANCE_FE_PAYMENT_METHODS })
  @Transform(normalizeMethod)
  @IsOptional()
  @IsIn(FINANCE_FE_PAYMENT_METHODS)
  method?: FinanceFePaymentMethod;

  @ApiPropertyOptional({ default: MANAGER_FINANCE_LIMITS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = MANAGER_FINANCE_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: MANAGER_FINANCE_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: MANAGER_FINANCE_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_FINANCE_LIMITS.MAX_LIMIT)
  limit?: number = MANAGER_FINANCE_LIMITS.DEFAULT_LIMIT;
}

/** Export query DTO for GET /api/v1/manager/finance/export. */
export class FinanceExportQueryDto {
  @ApiPropertyOptional({ enum: ['csv', 'pdf'], default: 'csv' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : 'csv',
  )
  @IsOptional()
  @IsIn(['csv', 'pdf'])
  format?: 'csv' | 'pdf' = 'csv';
}
