// RESPONSIBILITY: Validated DTOs for Admin payout settle (PAID) and reject (FAILED) actions.
// FLOW: HTTP PATCH -> ValidationPipe -> CommandController -> CommandService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

const trimOpt = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

/** Optional settlement reference stored on PAID payout transitions. */
export class AdminSettlePayoutDto {
  @ApiPropertyOptional({ maxLength: 100, example: 'UTR202701020001' })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(100)
  referenceCode?: string;
}

/** Optional rejection reason stored on FAILED payout transitions. */
export class AdminRejectPayoutDto {
  @ApiPropertyOptional({ maxLength: 300, example: 'Bank account IFSC mismatch.' })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(300)
  reason?: string;
}
