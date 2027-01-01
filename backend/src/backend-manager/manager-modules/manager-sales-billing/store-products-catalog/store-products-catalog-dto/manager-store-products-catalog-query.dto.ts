// RESPONSIBILITY: Query DTOs for store products list pagination, search, category/stock filters, sorting & ?format=rag (Rules 12, 67, 117).
// FLOW: Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { STORE_PRODUCT_LIMITS } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';

import type {
  StoreProductSortBy,
  StoreStockFilter,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

const normalizeAllFilter = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' || trimmed.toUpperCase() === 'ALL' ? undefined : trimmed;
};

/** Filterable product list query DTO extending shared PaginationQueryDto (`?format=json|rag`). */
export class ManagerStoreProductsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by product name, category, SKU, or barcode.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ description: 'Category filter (`ALL` treated as unfiltered).' })
  @IsOptional()
  @Transform(normalizeAllFilter)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ enum: ['IN_STOCK', 'OUT_OF_STOCK', 'LOW_STOCK'] })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    const cleaned = normalizeAllFilter({ value });
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(['IN_STOCK', 'OUT_OF_STOCK', 'LOW_STOCK'])
  stock?: StoreStockFilter;

  @ApiPropertyOptional({ enum: ['name', 'price', 'stock', 'createdAt'], default: 'createdAt' })
  @IsOptional()
  @IsIn(['name', 'price', 'stock', 'createdAt'])
  sortBy?: StoreProductSortBy;

  @ApiPropertyOptional({ enum: ['asc', 'desc', 'ASC', 'DESC'], default: 'desc' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC';
}

/** Optional format-only query DTO for detail and summary GET endpoints (`?format=json|rag`). */
export class ManagerStoreProductsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
