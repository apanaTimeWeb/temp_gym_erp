// RESPONSIBILITY: Validated DTO for Admin manual payment recording (Rule 109 integer minor units).
// FLOW: POST /api/v1/admin/finance/payments -> ValidationPipe -> CommandController -> RecordService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

const trimOpt = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim().toUpperCase() : value);

/** Server-validated payload for recording a settled member payment from the Admin console. */
export class AdminRecordPaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: 300000, description: 'Amount in integer minor units (e.g. paise).' })
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  amountMinor!: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @Transform(upper)
  @IsString()
  @MaxLength(3)
  currency?: string;

  @ApiProperty({ enum: ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY'] })
  @Transform(upper)
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY'])
  method!: string;

  @ApiPropertyOptional({ example: 1800, description: 'Optional GST rate in integer basis points (0..10000).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  taxRateBps?: number;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(100)
  referenceCode?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(300)
  notes?: string;
}
