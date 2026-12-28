// RESPONSIBILITY: Query DTOs for store order history pagination, search, method/status/date filters & ?format=rag (Rules 12, 67, 117).
// FLOW: Global ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  STORE_ORDER_LIMITS,
  STORE_ORDER_PATTERNS,
  STORE_ORDER_PAYMENT_METHODS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-constants/manager-store-order-management.constants';
import { StoreOrderStatus } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';

const normalizeAllUpper = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().toUpperCase();
  return trimmed === '' || trimmed === 'ALL' ? undefined : trimmed;
};

/** Filterable order-history query DTO extending shared PaginationQueryDto (`?format=json|rag`). */
export class ManagerStoreOrderListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by order UUID, order number, or line-item product name.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(STORE_ORDER_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: STORE_ORDER_PAYMENT_METHODS, description: 'Payment method filter (`ALL` = unfiltered).' })
  @IsOptional()
  @Transform(normalizeAllUpper)
  @IsIn([...STORE_ORDER_PAYMENT_METHODS])
  method?: string;

  @ApiPropertyOptional({ enum: StoreOrderStatus, description: 'Order lifecycle status filter (`ALL` = unfiltered).' })
  @IsOptional()
  @Transform(normalizeAllUpper)
  @IsEnum(StoreOrderStatus)
  status?: StoreOrderStatus;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Inclusive UTC start date (YYYY-MM-DD).' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(STORE_ORDER_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Inclusive UTC end date (YYYY-MM-DD).' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(STORE_ORDER_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({ enum: ['ASC', 'DESC', 'asc', 'desc'], default: 'DESC' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC';
}

/** Optional format-only query DTO for single order detail GET endpoint (`?format=json|rag`). */
export class ManagerStoreOrderFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
