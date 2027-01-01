// RESPONSIBILITY: Defines strictly typed OpenAPI response DTOs matching FE Zod envelope contracts (Rules 12, 28, 82, 116).
// FLOW: Swagger/OpenAPI metadata & controller response contracts -> ApiSuccess<null> / ApiSuccess<Posture>.

import { ApiProperty } from '@nestjs/swagger';

/** Security posture payload returned by GET /api/v1/trainer/trainer_profile/security. */
export class TrainerAccountSecurityPostureResponseDto {
  @ApiProperty({ format: 'uuid', description: 'Authenticated trainer user UUID.' })
  id!: string;

  @ApiProperty({ example: 'trainer@example.com', description: 'Primary sign-in email (masked in ?format=rag).' })
  email!: string;

  @ApiProperty({ example: false, description: 'Whether TOTP multi-factor authentication is enabled.' })
  mfaEnabled!: boolean;

  @ApiProperty({ example: true, description: 'Whether the trainer login account is active.' })
  accountActive!: boolean;

  @ApiProperty({ example: 2, description: 'Count of active non-revoked device sessions for this account.' })
  activeSessionCount!: number;

  @ApiProperty({ example: '2026-12-28T10:30:00.000Z', description: 'Last UTC update timestamp on user credentials.' })
  passwordLastUpdatedAt!: string;
}

/** Canonical envelope wrapper for GET /api/v1/trainer/trainer_profile/security. */
export class TrainerAccountSecurityPostureEnvelopeResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'Security posture loaded.' })
  message!: string;

  @ApiProperty({ type: TrainerAccountSecurityPostureResponseDto })
  data!: TrainerAccountSecurityPostureResponseDto;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}

/** Canonical envelope wrapper for PATCH /api/v1/trainer/trainer_profile/password (data strictly null for FE Zod parity). */
export class TrainerAccountSecurityPasswordEnvelopeResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'Password updated.' })
  message!: string;

  @ApiProperty({ nullable: true, example: null, type: Object })
  data!: null;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}
