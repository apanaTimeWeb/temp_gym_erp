// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/campaigns/recipients (Rules 12, 46, 94, 95).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import {
  CAMPAIGNS_LIMITS,
  CampaignAudienceCode,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

function upperTrim({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO resolving target audience recipients with optional branch UUID filter and pagination. */
export class CampaignRecipientsQueryDto {
  @ApiProperty({ enum: CampaignAudienceCode })
  @Transform(upperTrim) @IsEnum(CampaignAudienceCode)
  audienceId!: CampaignAudienceCode;

  @ApiPropertyOptional({ description: 'Optional target branch UUID (or ALL).' })
  @IsOptional() @Transform(trimOpt) @IsString()
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: CAMPAIGNS_LIMITS.MAX_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(CAMPAIGNS_LIMITS.MAX_PAGE)
  page: number = CAMPAIGNS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: CAMPAIGNS_LIMITS.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(CAMPAIGNS_LIMITS.MAX_LIMIT)
  limit: number = CAMPAIGNS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json', description: 'Optional response format projection.' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
