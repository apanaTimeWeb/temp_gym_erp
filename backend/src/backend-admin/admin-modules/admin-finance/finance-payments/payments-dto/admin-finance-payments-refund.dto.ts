// RESPONSIBILITY: Validated DTO for Admin payment refund/reversal command (Rules 12, 37, 46, 109).
// FLOW: HTTP JSON body -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController -> RefundService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

/** Request payload for `POST /api/v1/admin/finance/payments/:paymentId/refund`. */
export class AdminRefundPaymentDto {
  @ApiPropertyOptional({ minimum: 1, description: 'Partial refund amount in integer minor units (defaults to full remaining amount).' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountMinor?: number;

  @ApiProperty({ minLength: 3, maxLength: 300, description: 'Audit reason for reversing or refunding this payment.' })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}
