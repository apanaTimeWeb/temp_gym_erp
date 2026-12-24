// RESPONSIBILITY: Swagger/OpenAPI response DTOs for GET /api/v1/admin/sales/store-{orders,summary}.
// FLOW: QueryController @ApiResponse -> OpenAPI schema documentation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SalesStoreOrderItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 2 }) qty!: number;
  @ApiProperty({ example: 49900 }) price!: number;
  @ApiProperty({ example: '49900' }) priceMinor!: string;
  @ApiProperty({ example: '99800' }) lineTotalMinor!: string;
  @ApiProperty({ example: { name: 'Protein Shaker' } }) product!: { name: string };
}

export class SalesStoreOrderDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'ORD-1001' }) orderNumber!: string;
  @ApiProperty({ example: 99800 }) total!: number;
  @ApiProperty({ example: '99800' }) totalMinor!: string;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ example: 'UNSPECIFIED' }) method!: string;
  @ApiProperty({ example: false }) methodAvailable!: boolean;
  @ApiProperty({ example: 'PAID' }) status!: string;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiPropertyOptional({ format: 'uuid' }) customerId?: string;
  @ApiPropertyOptional({ example: '••••••3210' }) customerPhone?: string;
  @ApiProperty({ example: '2026-12-10T10:30:00.000Z' }) createdAt!: string;
  @ApiProperty({ type: [SalesStoreOrderItemDto] }) items!: SalesStoreOrderItemDto[];
}

export class SalesStoreProductDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'SKU-WHEY-1KG' }) sku!: string;
  @ApiProperty({ example: 'Whey Protein 1kg' }) name!: string;
  @ApiProperty({ example: 'GENERAL' }) category!: string;
  @ApiProperty({ example: false }) categoryAvailable!: boolean;
  @ApiProperty({ example: 249900 }) price!: number;
  @ApiProperty({ example: '249900' }) priceMinor!: string;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ example: 8 }) stock!: number;
  @ApiProperty({ example: true }) isActive!: boolean;
}

export class SalesStorePaginationMetaDto {
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 10 }) limit!: number;
  @ApiProperty({ example: 6 }) total!: number;
  @ApiProperty({ example: 1 }) totalPages!: number;
}

export class SalesStoreOrdersResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Store orders fetched successfully.' }) message!: string;
  @ApiProperty() data!: { orders: SalesStoreOrderDto[]; total: number; meta: SalesStorePaginationMetaDto };
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class SalesStoreSummaryResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Store summary fetched successfully.' }) message!: string;
  @ApiProperty() data!: {
    summary: {
      currencyCode: string;
      totalProducts: number;
      totalOrders: number;
      totalRevenue: number;
      totalRevenueMinor: string;
      lowStockProducts: SalesStoreProductDto[];
    };
  };
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
