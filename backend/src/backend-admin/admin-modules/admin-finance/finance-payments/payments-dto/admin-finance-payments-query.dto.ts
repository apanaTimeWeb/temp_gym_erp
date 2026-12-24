// RESPONSIBILITY: Validated query DTOs for finance-payments GET endpoints (Rules 12, 46, 94, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  PAYMENT_SORT_COLUMN_MAP,
  PaymentMethodFilter,
  PAYMENTS_LIMITS,
  PaymentStatusFilter,
  type PaymentSortDirection,
  type PaymentSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';

const SORT_KEYS = Object.keys(PAYMENT_SORT_COLUMN_MAP) as PaymentSortKey[];

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO for `GET /api/v1/admin/finance/payments/fetchPayments` and root `/`. */
export class AdminPaymentsListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: PAYMENTS_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYMENTS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PAYMENTS_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYMENTS_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: 'Optional branch UUID scoped to caller gym (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ maxLength: PAYMENTS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(PAYMENTS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: PaymentMethodFilter, default: PaymentMethodFilter.ALL })
  @IsOptional() @IsEnum(PaymentMethodFilter)
  method?: PaymentMethodFilter;

  @ApiPropertyOptional({ enum: PaymentStatusFilter, default: PaymentStatusFilter.ALL })
  @IsOptional() @IsEnum(PaymentStatusFilter)
  status?: PaymentStatusFilter;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'paidAt' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: PaymentSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: PaymentSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/finance/payments/member/:memberId`. */
export class AdminMemberPaymentsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: PAYMENTS_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYMENTS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PAYMENTS_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PAYMENTS_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'paidAt' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: PaymentSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: PaymentSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
