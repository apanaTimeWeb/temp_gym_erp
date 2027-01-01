// RESPONSIBILITY: Validated body DTO for POST /api/v1/admin/hr/dues/pay (Rules 12, 46, 95, 109, 118).
// FLOW: HTTP Body -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  STAFF_DUES_LIMITS,
  STAFF_DUES_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import { StaffDuePaymentMode } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Body DTO for `POST /api/v1/admin/hr/dues/pay`. */
export class PayStaffDueDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ minimum: 1, maximum: STAFF_DUES_LIMITS.MAX_SAFE_MINOR, description: 'Payment amount in integer minor units.' })
  @IsInt() @Min(1) @Max(STAFF_DUES_LIMITS.MAX_SAFE_MINOR)
  amount!: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional() @Transform(trimOpt) @IsString() @Length(3, 3) @Matches(STAFF_DUES_PATTERNS.ISO_CURRENCY)
  currency?: string;

  @ApiPropertyOptional({ enum: StaffDuePaymentMode })
  @IsOptional() @IsEnum(StaffDuePaymentMode)
  paymentMode?: StaffDuePaymentMode;

  @ApiPropertyOptional({ maxLength: STAFF_DUES_LIMITS.MAX_NOTES_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(STAFF_DUES_LIMITS.MAX_NOTES_LENGTH)
  notes?: string;

  @ApiPropertyOptional({ maxLength: STAFF_DUES_LIMITS.MAX_REF_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(STAFF_DUES_LIMITS.MAX_REF_LENGTH)
  referenceCode?: string;

  @ApiPropertyOptional({ description: 'Optional ISO-8601 payment timestamp or date.' })
  @IsOptional() @Transform(trimOpt) @IsISO8601()
  date?: string;
}
