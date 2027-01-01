// RESPONSIBILITY: Validated write DTOs for POST/PATCH /api/v1/admin/hr/payrolls (Rules 12, 46, 95, 109, 118).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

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
}
