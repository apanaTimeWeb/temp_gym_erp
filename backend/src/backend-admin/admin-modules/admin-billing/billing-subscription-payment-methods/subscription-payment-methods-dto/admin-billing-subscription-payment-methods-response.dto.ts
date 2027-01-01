// RESPONSIBILITY: PCI-safe OpenAPI/Swagger response DTO schema for payment methods (Rules 12, 35, 82A, 95, 116).
// FLOW: QueryController declares @ApiResponse({ type }) -> accurate OpenAPI contract without gateway tokens.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TenantPaymentMethodType } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

/** Swagger DTO matching FE `PaymentMethod` without exposing raw PAN/CVV/gateway tokens. */
export class PaymentMethodResponseDto implements PaymentMethodWire {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: TenantPaymentMethodType }) type!: TenantPaymentMethodType;
  @ApiPropertyOptional({ example: '4242' }) last4?: string;
  @ApiPropertyOptional({ example: 'Visa' }) brand?: string;
  @ApiPropertyOptional({ example: 'gy••••••@okaxis' }) upiId?: string;
  @ApiPropertyOptional({ example: 'HDFC Bank' }) bankName?: string;
  @ApiPropertyOptional({ example: 12 }) expiryMonth?: number;
  @ApiPropertyOptional({ example: 2027 }) expiryYear?: number;
  @ApiProperty() isDefault!: boolean;
}
