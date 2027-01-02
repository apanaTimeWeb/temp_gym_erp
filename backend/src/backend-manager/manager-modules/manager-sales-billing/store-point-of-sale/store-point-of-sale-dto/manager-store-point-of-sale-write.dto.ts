// RESPONSIBILITY: Validated write DTOs for POST /api/v1/manager/store/orders (Rules 10, 67, 82A, 109).
// FLOW: ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { STORE_POS_LIMITS } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

const sanitizeTextField = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Single POS cart item; optional client `price` is accepted for FE wire parity and ignored server-side. */
export class CreateStorePosOrderItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ minimum: 1, maximum: STORE_POS_LIMITS.MAX_ITEM_QTY })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(STORE_POS_LIMITS.MAX_ITEM_QTY)
  qty!: number;

  @ApiPropertyOptional({ description: 'Ignored server-side; authoritative price is loaded from TENANT_DB.store_products.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price?: number;
}

/** POS checkout payload; optional client `total`/`status` are accepted for FE parity and always overwritten server-side. */
export class CreateStorePosOrderDto {
  @ApiProperty({ type: [CreateStorePosOrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(STORE_POS_LIMITS.MAX_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => CreateStorePosOrderItemDto)
  items!: CreateStorePosOrderItemDto[];

  @ApiProperty({ example: 'CASH' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(STORE_POS_LIMITS.MAX_METHOD_LEN)
  method!: string;

  @ApiPropertyOptional({ maxLength: STORE_POS_LIMITS.MAX_NOTES_LEN })
  @IsOptional()
  @Transform(sanitizeTextField)
  @IsString()
  @MaxLength(STORE_POS_LIMITS.MAX_NOTES_LEN)
  notes?: string;

  @ApiPropertyOptional({ maxLength: STORE_POS_LIMITS.MAX_CUSTOMER_NAME_LEN })
  @IsOptional()
  @Transform(sanitizeTextField)
  @IsString()
  @MaxLength(STORE_POS_LIMITS.MAX_CUSTOMER_NAME_LEN)
  customerName?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional branch member UUID linked to store_orders.member_id.' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Ignored server-side; authoritative total is recomputed in minor units.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  total?: number;

  @ApiPropertyOptional({ description: 'Ignored server-side; POS orders always persist as PAID.' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  status?: string;

  @ApiPropertyOptional({ maxLength: 40, description: 'Optional promo coupon code validated and redeemed server-side under FOR UPDATE.' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() ? value.trim().toUpperCase() : undefined))
  @IsString()
  @MaxLength(40)
  couponCode?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 2800, description: 'Optional GST rate in basis points (e.g. 1800 = 18%).' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2800)
  taxRateBps?: number;
}

/** Request payload for `POST /api/v1/manager/store/validate-coupon`. */
export class ValidateStorePosCouponDto {
  @ApiProperty({ maxLength: 40, example: 'WELCOME10' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code!: string;

  @ApiProperty({ minimum: 0, description: 'Cart subtotal in integer minor units.' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  subtotalMinor!: number;
}
