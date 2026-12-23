// RESPONSIBILITY: Validates POST /api/v1/landing/contact request body matching frontend Zod schema 1:1 (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> PublicLandingContactCreateDto -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Request DTO mirroring frontend PublicLandingContactApiPayloadSchema 1:1.
 */
export class PublicLandingContactCreateDto {
  @ApiProperty({ description: 'Sender full name', maxLength: 120, example: 'Priya Singh' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Sender email address',
    maxLength: 254,
    example: 'priya@example.com',
  })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    description: 'Inquiry message body',
    maxLength: 2000,
    example: 'Interested in multi-branch Gym ERP pricing.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message!: string;
}
