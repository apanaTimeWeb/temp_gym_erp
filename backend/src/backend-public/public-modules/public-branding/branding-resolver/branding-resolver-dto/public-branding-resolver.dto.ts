// RESPONSIBILITY: Validated query DTO for GET /api/v1/public/branding?host=... (Rules 10, 46, 116).
// FLOW: Express query -> ValidationPipe -> PublicBrandingResolverQueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

import { PUBLIC_BRANDING_DEFAULTS } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-constants/public-branding-resolver.constants';

const trimOpt = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query parameter DTO accepting optional hostname (gracefully defaults to platform branding if blank/unknown). */
export class PublicBrandingQueryDto {
  @ApiPropertyOptional({ example: 'app.mygym.com', maxLength: PUBLIC_BRANDING_DEFAULTS.HOST_MAX_LEN })
  @IsOptional()
  @Transform(trimOpt)
  @IsString()
  @MaxLength(PUBLIC_BRANDING_DEFAULTS.HOST_MAX_LEN)
  host?: string;
}
