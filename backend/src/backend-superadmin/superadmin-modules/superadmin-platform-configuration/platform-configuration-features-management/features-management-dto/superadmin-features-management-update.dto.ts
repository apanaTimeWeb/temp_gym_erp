// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/features/flags/:id update payload (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.updateFlag.

import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { FEATURES_MANAGEMENT_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';

/** Partial update DTO for flag metadata, global toggle state, or canary rollout tenant list. */
export class SuperadminFeatureFlagUpdateDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: FEATURES_MANAGEMENT_LIMITS.MAX_NAME_LENGTH })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(FEATURES_MANAGEMENT_LIMITS.MAX_NAME_LENGTH)
  name?: string;

  @ApiPropertyOptional({ maxLength: FEATURES_MANAGEMENT_LIMITS.MAX_DESCRIPTION_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(FEATURES_MANAGEMENT_LIMITS.MAX_DESCRIPTION_LENGTH)
  description?: string;

  @ApiPropertyOptional()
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
