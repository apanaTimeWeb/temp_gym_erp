// RESPONSIBILITY: Validates POST /api/v1/superadmin/features/flags creation payload (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.createFlag.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import {
  FEATURE_FLAG_KEY_PATTERN,
  FEATURES_MANAGEMENT_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';

/** Creation DTO matching FE FeatureFlag creation payload while supporting optional explicit flagKey. */
export class SuperadminFeatureFlagCreateDto {
  @ApiProperty({ minLength: 1, maxLength: FEATURES_MANAGEMENT_LIMITS.MAX_NAME_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(FEATURES_MANAGEMENT_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiPropertyOptional({ pattern: FEATURE_FLAG_KEY_PATTERN.source })
  @IsOptional()
  @IsString()
  @Matches(FEATURE_FLAG_KEY_PATTERN)
  flagKey?: string;

  @ApiPropertyOptional({ maxLength: FEATURES_MANAGEMENT_LIMITS.MAX_DESCRIPTION_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(FEATURES_MANAGEMENT_LIMITS.MAX_DESCRIPTION_LENGTH)
  description?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isGlobalEnabled?: boolean;

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(FEATURES_MANAGEMENT_LIMITS.MAX_ENABLED_TENANTS)
  @IsUUID('all', { each: true })
  enabledTenantIds?: string[];
}
