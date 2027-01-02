// RESPONSIBILITY: Validated DTOs with Swagger metadata for Member Portal self-service endpoints (Rules 10, 46, 116).
// FLOW: Express JSON -> ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trimOpt = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Safe self-service member profile fields editable by the owning MEMBER actor. */
export class UpdateMemberSelfProfileDto {
  @ApiPropertyOptional({ example: '+919876543210', minLength: 7, maxLength: 20 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MinLength(7)
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: '42 Marine Drive', maxLength: 300 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional({ example: 'Jane Doe', maxLength: 120 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string;

  @ApiPropertyOptional({ example: '+919876543211', maxLength: 20 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(20)
  emergencyContactPhone?: string;

  @ApiPropertyOptional({ example: 'O+', description: 'Valid ABO blood group or empty string.' })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @Matches(/^(?:|(A|B|AB|O)[+-])$/, {
    message: 'Blood group must be one of A+, A-, B+, B-, AB+, AB-, O+, O-.',
  })
  bloodGroup?: string;
}

/** Payload for daily idempotent QR self check-in. */
export class MemberQrCheckInDto {
  @ApiPropertyOptional({ example: 'BRANCH-CHECKIN-QR', maxLength: 120 })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(120)
  qrCode?: string;
}
