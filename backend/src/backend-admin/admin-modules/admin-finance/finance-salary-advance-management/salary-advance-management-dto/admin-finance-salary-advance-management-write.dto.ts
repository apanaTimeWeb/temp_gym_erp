// RESPONSIBILITY: Validated body DTO for POST /api/v1/admin/hr/advances (Rules 12, 46, 95, 109, 118).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  SALARY_ADVANCE_LIMITS,
  SALARY_ADVANCE_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import { SalaryAdvancePaymentMode } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Body DTO for `POST /api/v1/admin/hr/advances`. */
export class CreateSalaryAdvanceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ minimum: 1, maximum: SALARY_ADVANCE_LIMITS.MAX_SAFE_MINOR, description: 'Advance amount in integer minor units.' })
  @IsInt() @Min(1) @Max(SALARY_ADVANCE_LIMITS.MAX_SAFE_MINOR)
  amount!: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional() @Transform(trimOpt) @IsString() @Length(3, 3) @Matches(SALARY_ADVANCE_PATTERNS.ISO_CURRENCY)
  currency?: string;

  @ApiPropertyOptional({ enum: SalaryAdvancePaymentMode })
  @IsOptional() @IsEnum(SalaryAdvancePaymentMode)
  paymentMode?: SalaryAdvancePaymentMode;

  @ApiPropertyOptional({ maxLength: SALARY_ADVANCE_LIMITS.MAX_REASON_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(SALARY_ADVANCE_LIMITS.MAX_REASON_LENGTH)
  reason?: string;

  @ApiPropertyOptional({ maxLength: SALARY_ADVANCE_LIMITS.MAX_NOTES_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(SALARY_ADVANCE_LIMITS.MAX_NOTES_LENGTH)
  notes?: string;

  @ApiPropertyOptional({ maxLength: SALARY_ADVANCE_LIMITS.MAX_REF_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(SALARY_ADVANCE_LIMITS.MAX_REF_LENGTH)
  referenceCode?: string;

  @ApiPropertyOptional({ description: 'Optional ISO-8601 disbursement timestamp or date.' })
  @IsOptional() @Transform(trimOpt) @IsISO8601()
  date?: string;
}
