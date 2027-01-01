// RESPONSIBILITY: Validated command DTOs for store product create and partial update (Rules 10, 46, 67, 109).
// FLOW: Global ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  STORE_PRODUCT_LIMITS,
  STORE_PRODUCT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Payload for creating a new branch store product SKU (prices are integer minor units — Rule 109). */
export class CreateStoreProductDto {
  @ApiProperty({ example: 'Whey Protein (2kg)', minLength: 2, maxLength: 140 })
  @Transform(sanitizeText)
  @IsString()
  @Length(STORE_PRODUCT_LIMITS.NAME_MIN, STORE_PRODUCT_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ example: 'Supplements', maxLength: 64 })
  @Transform(sanitizeText)
  @IsString()
  @Length(1, STORE_PRODUCT_LIMITS.CATEGORY_MAX)
  category!: string;

  @ApiProperty({ example: 450000, description: 'Selling price in integer minor units.' })
  @IsInt()
  @Min(0)
  @Max(STORE_PRODUCT_LIMITS.MAX_PRICE_MINOR)
  price!: number;

  @ApiPropertyOptional({ example: 25, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(STORE_PRODUCT_LIMITS.MAX_STOCK_QTY)
  stock?: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(STORE_PRODUCT_PATTERNS.ISO_CURRENCY)
  currency?: string;

  @ApiPropertyOptional({ example: 'SUP-WHEY-001', maxLength: 64 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.SKU_MAX)
  sku?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.DESC_MAX)
  description?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.IMAGE_URL_MAX)
  imageUrl?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'Tub', maxLength: 40 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.UNIT_MAX)
  unit?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(STORE_PRODUCT_LIMITS.BARCODE_MAX)
  barcode?: string;

  @ApiPropertyOptional({ example: 380000, description: 'Purchase cost in integer minor units.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(STORE_PRODUCT_LIMITS.MAX_PRICE_MINOR)
  costPrice?: number;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(STORE_PRODUCT_LIMITS.MAX_STOCK_QTY)
  reorderThreshold?: number;
}

/** Partial update DTO for PATCH /api/v1/manager/store/products/:id inheriting Swagger & validator metadata. */
export class UpdateStoreProductDto extends PartialType(CreateStoreProductDto) {}
