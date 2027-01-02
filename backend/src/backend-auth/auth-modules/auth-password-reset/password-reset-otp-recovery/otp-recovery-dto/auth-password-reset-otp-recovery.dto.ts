// RESPONSIBILITY: Validated DTOs with Swagger metadata for 3-step OTP password reset (Rules 10, 46, 116).
// FLOW: Express JSON -> ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> AuthPasswordResetCommandController.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trimLower = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Request payload for step 1: POST /api/v1/auth/password-reset/request. */
export class AuthPasswordResetRequestDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @Transform(trimLower)
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

/** Request payload for step 2: POST /api/v1/auth/password-reset/verify. */
export class AuthPasswordResetVerifyDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @Transform(trimLower)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '123456', pattern: '^\\d{6}$' })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code.' })
  otpCode!: string;
}

/** Request payload for step 3: POST /api/v1/auth/password-reset/confirm. */
export class AuthPasswordResetConfirmDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @Transform(trimLower)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 32, maxLength: 128 })
  @Transform(trimString)
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  resetToken!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}
