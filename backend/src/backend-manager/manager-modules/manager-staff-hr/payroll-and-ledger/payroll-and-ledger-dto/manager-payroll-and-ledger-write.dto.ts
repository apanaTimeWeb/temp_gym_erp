// RESPONSIBILITY: Validated write DTOs for all 6 payroll-and-ledger mutations (Rules 10, 67, 82A, 109).
// FLOW: ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  PAYROLL_LEDGER_LIMITS,
  PAYROLL_LEDGER_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

export class GeneratePayrollsDto {
  @ApiProperty({ example: '2026-12' })
  @IsString()
  @Matches(PAYROLL_LEDGER_PATTERNS.MONTH)
  month!: string;
}

class PayrollMutableFieldsDto {
  @ApiPropertyOptional({ description: 'Gross/total salary in integer minor units.' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647)
  amount?: number;

  @ApiPropertyOptional({ description: 'Net payable minor units.' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647)
  netPayable?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647)
  paidAmount?: number;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647)
  pendingAmount?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(24)
  status?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(40)
  paymentMode?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsDateString()
  paidAt?: string;

  @ApiPropertyOptional({ maxLength: PAYROLL_LEDGER_LIMITS.MAX_NOTES_LEN })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(PAYROLL_LEDGER_LIMITS.MAX_NOTES_LEN)
  notes?: string;
}

export class CreatePayrollDto extends PayrollMutableFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12' })
  @IsString()
  @Matches(PAYROLL_LEDGER_PATTERNS.MONTH)
  month!: string;
}

export class UpdatePayrollDto extends PayrollMutableFieldsDto {}

export class UpdatePayrollStatusDto {
  @ApiProperty({ enum: ['PENDING', 'PARTIAL', 'PAID'] })
  @IsString() @IsNotEmpty() @MaxLength(24)
  status!: string;
}

export class RecordStaffLedgerPaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ description: 'Positive amount in integer minor units.' })
  @Type(() => Number) @IsInt() @Min(1) @Max(2147483647)
  amount!: number;

  @ApiPropertyOptional({ example: 'BANK_TRANSFER' })
  @IsOptional() @IsString() @MaxLength(40)
  paymentMode?: string;

  @ApiPropertyOptional({ maxLength: PAYROLL_LEDGER_LIMITS.MAX_NOTES_LEN })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(PAYROLL_LEDGER_LIMITS.MAX_NOTES_LEN)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(80)
  referenceNo?: string;
}
