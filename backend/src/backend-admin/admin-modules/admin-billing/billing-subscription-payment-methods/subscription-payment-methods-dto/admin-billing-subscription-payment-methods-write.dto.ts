// RESPONSIBILITY: Validated mutation DTO for setDefaultPaymentMethod & removePaymentMethod (Rules 12, 37, 46).
// FLOW: Request JSON body -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { PAYMENT_METHODS_PATTERNS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import { TenantPaymentMethodType } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

function trimVal({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function trimOptional({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/** Shared strict UUID payload for `POST /setDefaultPaymentMethod` and `DELETE /removePaymentMethod`. */
export class PaymentMethodIdDto {
  @ApiProperty({ description: 'UUID of the tokenized payment method owned by authenticated gym.' })
  @Transform(trimVal)
  @IsString()
  @Matches(PAYMENT_METHODS_PATTERNS.UUID, { message: 'id must be a valid UUID.' })
  id!: string;
}

/** PCI-safe tokenized payload for `POST /addPaymentMethod` (ZERO raw PAN/CVV/bank password accepted). */
export class AddPaymentMethodDto {
  @ApiProperty({ enum: TenantPaymentMethodType })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsEnum(TenantPaymentMethodType)
  methodType!: TenantPaymentMethodType;

  @ApiPropertyOptional({ maxLength: 40, default: 'RAZORPAY' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(40)
  provider?: string;

  @ApiPropertyOptional({ maxLength: 160, description: 'Gateway token reference (never raw card PAN).' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MinLength(4)
  @MaxLength(160)
  gatewayTokenId?: string;

  @ApiPropertyOptional({ maxLength: 40, example: 'VISA' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(40)
  brand?: string;

  @ApiPropertyOptional({ example: '4242', description: 'Strictly last 4 card digits.' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @Matches(PAYMENT_METHODS_PATTERNS.LAST4, { message: 'last4 must be exactly 4 digits.' })
  last4?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 12 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  expiryMonth?: number;

  @ApiPropertyOptional({ minimum: 2025, maximum: 2060 })
  @IsOptional()
  @IsInt()
  @Min(2025)
  @Max(2060)
  expiryYear?: number;

  @ApiPropertyOptional({ maxLength: 120, example: 'gym@okaxis' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @Matches(/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/, { message: 'upiId must be a valid UPI ID.' })
  @MaxLength(120)
  upiId?: string;

  @ApiPropertyOptional({ maxLength: 120, example: 'HDFC Bank' })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  bankName?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
