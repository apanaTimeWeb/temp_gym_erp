// RESPONSIBILITY: Validates legacy POST /api/v1/manager/finance/payments body (kept for Zero Feature Eviction; fails closed 409).
// FLOW: POST /api/v1/manager/finance/payments -> GlobalValidationPipe -> CommandController -> 409 CONTRACT_CONFLICT.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  FINANCE_FE_PAYMENT_METHODS,
  type FinanceFePaymentMethod,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';

/** Preserved DTO matching FE legacy payment collection contract (blocked by CONTRACT_CONFLICT until owner approval). */
export class CreateLegacyManagerPaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ description: 'Integer minor units', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  amount!: number;

  @ApiProperty({ enum: FINANCE_FE_PAYMENT_METHODS })
  @IsIn(FINANCE_FE_PAYMENT_METHODS)
  method!: FinanceFePaymentMethod;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;
}
