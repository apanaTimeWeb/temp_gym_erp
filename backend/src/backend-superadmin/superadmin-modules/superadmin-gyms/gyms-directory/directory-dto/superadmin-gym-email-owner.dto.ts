// RESPONSIBILITY: Validates POST /superadmin/gyms/:gymId/email owner-contact request payload (Rules 15, 113, 116).
// FLOW: HTTP body -> GlobalValidationPipe -> SuperadminGymsCommandController.emailGymOwner -> outbox event.

import { ApiProperty } from '@nestjs/swagger';

import { IsString, MaxLength, MinLength } from 'class-validator';

/** Payload for queueing a direct gym-owner email via durable outbox (Rule 113 — never fakes SMTP send). */
export class SuperadminGymEmailOwnerDto {
  @ApiProperty({ minLength: 2, maxLength: 200 })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  subject!: string;

  @ApiProperty({ minLength: 2, maxLength: 5000 })
  @IsString()
  @MinLength(2)
  @MaxLength(5000)
  message!: string;
}
