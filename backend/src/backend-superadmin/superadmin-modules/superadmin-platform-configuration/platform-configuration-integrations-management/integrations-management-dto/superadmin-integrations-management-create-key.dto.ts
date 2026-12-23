// RESPONSIBILITY: Validates POST /api/v1/superadmin/integrations/keys payload (Rules 15, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.generateApiKey.

import { ApiProperty } from '@nestjs/swagger';

import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import {
  INTEGRATION_KEY_SCOPES,
  INTEGRATIONS_MANAGEMENT_LIMITS,
  type IntegrationKeyScope,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';

/** Creation DTO matching FE SuperadminGenerateApiKeyFormSchema 1:1. */
export class SuperadminGenerateApiKeyDto {
  @ApiProperty({
    minLength: INTEGRATIONS_MANAGEMENT_LIMITS.MIN_LABEL_LENGTH,
    maxLength: INTEGRATIONS_MANAGEMENT_LIMITS.MAX_LABEL_LENGTH,
  })
  @IsString()
  @MinLength(INTEGRATIONS_MANAGEMENT_LIMITS.MIN_LABEL_LENGTH)
  @MaxLength(INTEGRATIONS_MANAGEMENT_LIMITS.MAX_LABEL_LENGTH)
  label!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  tenantId!: string;

  @ApiProperty({ enum: INTEGRATION_KEY_SCOPES, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(INTEGRATION_KEY_SCOPES.length)
  @IsIn(INTEGRATION_KEY_SCOPES, { each: true })
  scopes!: IntegrationKeyScope[];
}
