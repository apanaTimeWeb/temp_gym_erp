// RESPONSIBILITY: Swagger/OpenAPI response DTO matching FE `orderSchema` 1:1 (Rules 67, 82A, 109).
// FLOW: CommandController @ApiResponse -> documents canonical minor-unit POS order response.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Product summary embedded in POS order response item. */
export class StorePosOrderItemProductDto {
  @ApiProperty({ example: 'Whey Protein 1kg' })
  name!: string;

  @ApiPropertyOptional({ example: 'Tub' })
  unit?: string;
}

/** Line item returned inside POST /api/v1/manager/store/orders response. */
export class StorePosOrderItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 2 })
  qty!: number;

  @ApiProperty({ example: 250000 })
  price!: number;

  @ApiProperty({ type: StorePosOrderItemProductDto })
  product!: StorePosOrderItemProductDto;
}

/** Created POS order payload matching FE `orderSchema` (+ orderNumber & currency). */
export class StorePosOrderResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'POS-20261226-A1B2C3D4' })
  orderNumber!: string;

  @ApiProperty({ example: 500000 })
  total!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: 'CASH' })
  method!: string;

  @ApiProperty({ example: 'PAID' })
  status!: string;

  @ApiProperty({ example: 'NONE' })
  returnStatus!: string;

  @ApiProperty({ example: '2026-12-26T08:42:19.000Z' })
  createdAt!: string;

  @ApiProperty({ example: 0 })
  gstAmount!: number;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  customerId?: string;

  @ApiProperty({ type: [StorePosOrderItemResponseDto] })
  items!: StorePosOrderItemResponseDto[];
}
