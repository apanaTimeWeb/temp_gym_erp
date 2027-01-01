// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/profile mirroring frontend personalSchema 1:1 (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> SuperadminAccountProfileUpdateDto -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Validate,
  type ValidatorConstraintInterface,
  ValidatorConstraint,
} from 'class-validator';

import {
  SUPERADMIN_PROFILE_LANGUAGE_OPTIONS,
  SUPERADMIN_PROFILE_PHONE_PATTERN,
  SUPERADMIN_PROFILE_TIMEZONE_OPTIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-constants/superadmin-account-profile-overview.constants';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Custom validator enforcing 10-15 digits matching frontend personalSchema refine(). */
@ValidatorConstraint({ name: 'superadminPhoneDigitCount', async: false })
class SuperadminPhoneDigitCountConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string') {
      return false;
    }
    const digits = value.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }

  defaultMessage(): string {
    return 'phone must contain between 10 and 15 digits';
  }
}

/** Request DTO for PATCH /api/v1/superadmin/profile (matches UpdateSuperadminAccountProfilePayload 1:1). */
export class SuperadminAccountProfileUpdateDto {
  @ApiProperty({ description: 'Display name', minLength: 2, maxLength: 120, example: 'Aarav Rao' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Formatted contact phone containing 10 to 15 digits',
    maxLength: 24,
    example: '+91 9876543210',
  })
  @Transform(trimString)
  @IsString()
  @MaxLength(24)
  @Matches(SUPERADMIN_PROFILE_PHONE_PATTERN, {
    message: 'phone contains invalid characters',
  })
  @Validate(SuperadminPhoneDigitCountConstraint)
  phone!: string;

  @ApiPropertyOptional({
    description: 'Preferred IANA display timezone',
    enum: SUPERADMIN_PROFILE_TIMEZONE_OPTIONS,
  })
  @Transform(trimString)
  @IsOptional()
  @IsIn(SUPERADMIN_PROFILE_TIMEZONE_OPTIONS)
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Preferred UI language (en or hi)',
    enum: SUPERADMIN_PROFILE_LANGUAGE_OPTIONS,
  })
  @Transform(trimString)
  @IsOptional()
  @IsIn(SUPERADMIN_PROFILE_LANGUAGE_OPTIONS)
  language?: string;
}
