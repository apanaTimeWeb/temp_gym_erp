// RESPONSIBILITY: Defines Swagger/OpenAPI response DTOs matching frontend TrainerProfileDataSchema 1:1 (Rules 12, 28, 82, 82A, 116).
// FLOW: Mapper.toResponseDto() -> TrainerAccountPersonalProfileResponseDto -> ResponseInterceptor -> ApiSuccess envelope.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Emergency contact sub-object returned when stored on staff/profile rows. */
export class TrainerProfileEmergencyContactResponseDto {
  @ApiProperty({ example: 'Ananya Trainer' })
  name!: string;

  @ApiProperty({ example: '+919876500001' })
  phone!: string;

  @ApiProperty({ example: 'Spouse' })
  relation!: string;
}

/** Nested masked payout details sub-object (raw bank/UPI never echoed unmasked — Rule 35 & Rule 53). */
export class TrainerProfileBankDetailsResponseDto {
  @ApiPropertyOptional({ example: 'HDFC Bank' })
  bankName?: string;

  @ApiPropertyOptional({ description: 'Masked account number preserving last 4 characters.', example: '******7890' })
  accountNumber?: string;

  @ApiPropertyOptional({ example: 'HDFC0001234' })
  ifscCode?: string;

  @ApiPropertyOptional({ example: 'Michael Trainer' })
  accountHolderName?: string;

  @ApiPropertyOptional({ description: 'Masked UPI VPA identifier.', example: 'mi***@oksbi' })
  upiId?: string;
}

/** Complete trainer personal profile response DTO (zero internal gymId/branchId leakage — Rule 0G). */
export class TrainerAccountPersonalProfileResponseDto {
  @ApiProperty({ description: 'Trainer staff UUID.', example: '11111111-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ example: 'Michael Trainer' })
  name!: string;

  @ApiProperty({ example: 'trainer@example.com' })
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  phone!: string;

  @ApiProperty({ example: 'TRAINER' })
  role!: string;

  @ApiProperty({ type: [String], example: ['Strength & Conditioning'] })
  specialization!: string[];

  @ApiProperty({ description: 'Civil ISO joining date (YYYY-MM-DD) or ISO-8601 UTC fallback.', example: '2024-01-15' })
  joinedAt!: string;

  @ApiProperty({ example: 'MT' })
  avatarInitial!: string;

  @ApiPropertyOptional({ type: [String] })
  certifications?: string[];

  @ApiPropertyOptional({ type: [String] })
  specialties?: string[];

  @ApiPropertyOptional({ type: TrainerProfileEmergencyContactResponseDto })
  emergencyContact?: TrainerProfileEmergencyContactResponseDto;

  @ApiPropertyOptional()
  bio?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 50 })
  experienceYears?: number;

  @ApiPropertyOptional({ description: 'Validated http(s) avatar URL only.' })
  profilePhotoUrl?: string;

  @ApiPropertyOptional({ type: [String] })
  languagesSpoken?: string[];

  @ApiPropertyOptional({ type: TrainerProfileBankDetailsResponseDto })
  bankDetails?: TrainerProfileBankDetailsResponseDto;

  @ApiPropertyOptional()
  bankName?: string;

  @ApiPropertyOptional({ description: 'Masked bank account number preserving last 4 characters.' })
  accountNumber?: string;

  @ApiPropertyOptional()
  ifscCode?: string;

  @ApiPropertyOptional()
  accountHolderName?: string;

  @ApiPropertyOptional({ description: 'Masked UPI VPA identifier.' })
  upiId?: string;
}

/** OpenAPI wrapper documenting canonical ApiSuccess<TrainerAccountPersonalProfileResponseDto> envelope. */
export class TrainerAccountPersonalProfileEnvelopeResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'Trainer profile loaded successfully.' })
  message!: string;

  @ApiProperty({ type: TrainerAccountPersonalProfileResponseDto })
  data!: TrainerAccountPersonalProfileResponseDto;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  requestId!: string;
}
