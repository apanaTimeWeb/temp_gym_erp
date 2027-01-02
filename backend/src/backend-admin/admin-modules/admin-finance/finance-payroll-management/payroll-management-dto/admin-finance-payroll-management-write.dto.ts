// RESPONSIBILITY: Validated write DTOs for POST/PATCH /api/v1/admin/hr/payrolls (Rules 12, 46, 95, 109, 118).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  PAYROLL_LIMITS,
  PAYROLL_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import { PayrollPaymentMode } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Body DTO for `POST /api/v1/admin/hr/payrolls`. */
export class CreatePayrollDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12' })
  @Transform(trimOpt) @IsString() @Matches(PAYROLL_PATTERNS.PERIOD_MONTH)
  month!: string;

  @ApiProperty({ minimum: 0, description: 'Total payroll amount in integer minor units.' })
  @IsInt() @Min(0) @Max(2147483647)
  amount!: number;

  @ApiPropertyOptional({ minimum: 0, default: 0, description: 'Initial paid amount in integer minor units.' })
  @IsOptional() @IsInt() @Min(0) @Max(2147483647)
  paidAmount?: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional() @Transform(trimOpt) @IsString() @Length(3, 3) @Matches(PAYROLL_PATTERNS.ISO_CURRENCY)
  currency?: string;

  @ApiPropertyOptional({ enum: PayrollPaymentMode })
  @IsOptional() @IsEnum(PayrollPaymentMode)
  paymentMode?: PayrollPaymentMode;

  @ApiPropertyOptional({ maxLength: PAYROLL_LIMITS.MAX_NOTES_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(PAYROLL_LIMITS.MAX_NOTES_LENGTH)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(80)
  referenceCode?: string;

  @ApiPropertyOptional({ default: false, description: 'When true, server recomputes net payable from base - approved leaves - open advances + PT commission and marks advances RECOVERED.' })
  @IsOptional() @IsBoolean()
  applyDeductions?: boolean;

  @ApiPropertyOptional({ minimum: 0, maximum: 10000, default: 0, description: 'Explicit PT commission rate in basis points (1000 = 10%).' })
  @IsOptional() @IsInt() @Min(0) @Max(10000)
  ptCommissionRateBps?: number;
}

/** Body DTO for `PATCH /api/v1/admin/hr/payrolls/:id`. */
export class UpdatePayrollDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Optional consistency check; cannot differ from existing row.' })
  @IsOptional() @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(2147483647)
  amount?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(2147483647)
  paidAmount?: number;

  @ApiPropertyOptional({ enum: PayrollPaymentMode })
  @IsOptional() @IsEnum(PayrollPaymentMode)
  paymentMode?: PayrollPaymentMode;

  @ApiPropertyOptional({ maxLength: PAYROLL_LIMITS.MAX_NOTES_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(PAYROLL_LIMITS.MAX_NOTES_LENGTH)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(80)
  referenceCode?: string;

  @ApiPropertyOptional({ default: false, description: 'When true, server recomputes net payable from base - approved leaves - open advances + PT commission and marks advances RECOVERED.' })
  @IsOptional() @IsBoolean()
  applyDeductions?: boolean;

  @ApiPropertyOptional({ minimum: 0, maximum: 10000, default: 0, description: 'Explicit PT commission rate in basis points (1000 = 10%).' })
  @IsOptional() @IsInt() @Min(0) @Max(10000)
  ptCommissionRateBps?: number;
}

/** Body DTO for `POST /api/v1/admin/hr/payrolls/:id/reverse`. */
export class ReversePayrollDto {
  @ApiProperty({ minLength: 3, maxLength: PAYROLL_LIMITS.MAX_NOTES_LENGTH, description: 'Audit reason for reversing payroll disbursement.' })
  @Transform(trimOpt) @IsString() @MinLength(3) @MaxLength(PAYROLL_LIMITS.MAX_NOTES_LENGTH)
  reason!: string;

  @ApiPropertyOptional({ minimum: 1, description: 'Optional partial reversal amount in integer minor units; defaults to full paid amount.' })
  @IsOptional() @IsInt() @Min(1) @Max(2147483647)
  amountMinor?: number;

  @ApiPropertyOptional({ enum: PayrollPaymentMode })
  @IsOptional() @IsEnum(PayrollPaymentMode)
  paymentMode?: PayrollPaymentMode;
}
