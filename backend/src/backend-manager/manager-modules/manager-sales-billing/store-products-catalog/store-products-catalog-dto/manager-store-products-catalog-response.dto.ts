// RESPONSIBILITY: Swagger/OpenAPI response DTOs for store-products-catalog wire contracts (Rules 82A, 109, 116).
// FLOW: Controllers declare @ApiResponse types for generated OpenAPI specs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** OpenAPI schema matching FE `productSchema` 1:1 (+ ISO-4217 currency). */
export class StoreProductResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Whey Protein (2kg)' })
  name!: string;

  @ApiProperty({ example: 'Supplements' })
  category!: string;

  @ApiProperty({ example: 450000, description: 'Integer minor units (Rule 109).' })
  price!: number;

  @ApiProperty({ example: 25 })
  stock!: number;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: 'SUP-WHEY-001' })
  sku!: string;

  @ApiProperty({ example: 10 })
  reorderThreshold!: number;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Tub' })
  unit?: string;

  @ApiPropertyOptional()
  barcode?: string;

  @ApiPropertyOptional({ example: 380000, description: 'Integer minor units.' })
  costPrice?: number;
}

/** OpenAPI schema for list wrapper `{ products, total }`. */
export class StoreProductListResponseDto {
  @ApiProperty({ type: [StoreProductResponseDto] })
  products!: StoreProductResponseDto[];

  @ApiProperty({ example: 3 })
  total!: number;
}

/** OpenAPI schema matching FE `storeSummarySchema` 1:1 (+ ISO-4217 currency). */
export class StoreSummaryResponseDto {
  @ApiProperty({ example: 12 })
  totalProducts!: number;

  @ApiProperty({ example: 15 })
  totalOrders!: number;

  @ApiProperty({ example: 2500000, description: 'Settled PAID order revenue in integer minor units.' })
  totalRevenue!: number;

  @ApiProperty({ type: [StoreProductResponseDto] })
  lowStockProducts!: StoreProductResponseDto[];

  @ApiProperty({ example: 'INR' })
  currency!: string;
}

/** OpenAPI schema for delete confirmation response. */
export class StoreProductDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
