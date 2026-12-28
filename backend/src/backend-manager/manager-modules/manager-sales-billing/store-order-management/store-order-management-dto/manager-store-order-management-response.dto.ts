// RESPONSIBILITY: Swagger/OpenAPI response DTOs for store-order-management wire contracts (Rules 82A, 109, 116).
// FLOW: QueryController declares @ApiResponse types for generated OpenAPI specs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  StoreOrderReturnStatus,
  StoreOrderStatus,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';

/** OpenAPI schema for nested product label inside an order line item. */
export class StoreOrderItemProductResponseDto {
  @ApiProperty({ example: 'Whey Protein (2kg)' })
  name!: string;

  @ApiPropertyOptional({ example: 'Tub' })
  unit?: string;
}

/** OpenAPI schema matching FE `orderItemResponseSchema` 1:1. */
export class StoreOrderItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  qty!: number;

  @ApiProperty({ example: 450000, description: 'Unit price in integer minor units (Rule 109).' })
  price!: number;

  @ApiProperty({ type: StoreOrderItemProductResponseDto })
  product!: StoreOrderItemProductResponseDto;
}

/** OpenAPI schema matching FE `orderSchema` 1:1 (+ orderNumber & ISO-4217 currency). */
export class StoreOrderResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'ORD-202612-0001' })
  orderNumber!: string;

  @ApiProperty({ example: 450000, description: 'Total order amount in integer minor units.' })
  total!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: 'UPI' })
  method!: string;

  @ApiProperty({ enum: StoreOrderStatus })
  status!: StoreOrderStatus;

  @ApiProperty({ enum: StoreOrderReturnStatus })
  returnStatus!: StoreOrderReturnStatus;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: 0, description: 'Applied GST in integer minor units.' })
  gstAmount!: number;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  customerId?: string;

  @ApiProperty({ type: [StoreOrderItemResponseDto] })
  items!: StoreOrderItemResponseDto[];
}

/** OpenAPI schema for list wrapper `{ orders, total }`. */
export class StoreOrderListResponseDto {
  @ApiProperty({ type: [StoreOrderResponseDto] })
  orders!: StoreOrderResponseDto[];

  @ApiProperty({ example: 4 })
  total!: number;
}
