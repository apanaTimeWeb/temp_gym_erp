// RESPONSIBILITY: Validated command DTO for POST /api/v1/trainer/trainer_earnings/advance-request (Rules 10, 46, 109).
// FLOW: HTTP Body -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  TRAINER_EARNINGS_MAX_ADVANCE_MINOR,
  TRAINER_EARNINGS_MAX_REASON_LEN,
  TRAINER_EARNINGS_MIN_ADVANCE_MINOR,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

/** Advance request DTO expecting integer minor units (paise, verified 1:1 from FE AdvanceModal). */
export class RequestTrainerAdvanceDto {
  @ApiProperty({
    description: 'Advance amount in integer minor units (paise; ₹1,000=100000 to ₹50,000=5000000)',
    example: 1500000,
    minimum: TRAINER_EARNINGS_MIN_ADVANCE_MINOR,
    maximum: TRAINER_EARNINGS_MAX_ADVANCE_MINOR,
  })
  @IsInt()
  @Min(TRAINER_EARNINGS_MIN_ADVANCE_MINOR)
  @Max(TRAINER_EARNINGS_MAX_ADVANCE_MINOR)
  amount!: number;

  @ApiProperty({ minLength: 1, maxLength: TRAINER_EARNINGS_MAX_REASON_LEN })
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1)
  @MaxLength(TRAINER_EARNINGS_MAX_REASON_LEN)
  reason!: string;

  @ApiProperty({ example: '2026-12-30' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  needByDate!: string;
}
