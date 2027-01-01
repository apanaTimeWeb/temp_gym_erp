// RESPONSIBILITY: Validated mutation DTO for setDefaultPaymentMethod & removePaymentMethod (Rules 12, 37, 46).
// FLOW: Request JSON body -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

import { PAYMENT_METHODS_PATTERNS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';

function trimVal({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Shared strict UUID payload for `POST /setDefaultPaymentMethod` and `DELETE /removePaymentMethod`. */
export class PaymentMethodIdDto {
  @ApiProperty({ description: 'UUID of the tokenized payment method owned by authenticated gym.' })
  @Transform(trimVal)
  @IsString()
  @Matches(PAYMENT_METHODS_PATTERNS.UUID, { message: 'id must be a valid UUID.' })
  id!: string;
}
