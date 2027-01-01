// RESPONSIBILITY: Strict query & mutation DTOs for /api/v1/superadmin/white-labeling/domains (Rules 12, 75, 83).
// FLOW: HTTP query/body -> ValidationPipe (whitelist + forbidNonWhitelisted) -> Controllers.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { WHITE_LABEL_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.constants';

import type {
  WhiteLabelStatusFilter,
  WhiteLabelWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

/** Query DTO for GET /api/v1/superadmin/white-labeling/domains. */
export class SuperadminWhiteLabelListQueryDto {
  @ApiPropertyOptional({
    description: 'Case-insensitive search across gym name or custom domain.',
    maxLength: WHITE_LABEL_LIMITS.MAX_SEARCH_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(WHITE_LABEL_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: ['all', 'pending', 'active', 'failed'] })
  @IsOptional()
  @IsIn(['all', 'pending', 'active', 'failed'])
  status?: WhiteLabelStatusFilter;

  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Output projection format (json or rag markdown).',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Body DTO for PATCH /api/v1/superadmin/white-labeling/domains/:id/status. */
export class SuperadminWhiteLabelUpdateStatusDto {
  @ApiProperty({ enum: ['pending', 'active', 'failed'] })
  @IsIn(['pending', 'active', 'failed'])
  status!: WhiteLabelWireStatus;
}
