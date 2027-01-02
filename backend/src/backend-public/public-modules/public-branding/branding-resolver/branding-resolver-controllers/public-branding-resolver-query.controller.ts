// RESPONSIBILITY: Thin CQRS query controller exposing GET /api/v1/public/branding?host=... with ?format=rag (Rules 12, 116, 117).
// FLOW: HTTP GET -> @Public() -> RateLimitTier(PUBLIC_FORM) -> QueryService -> ApiSuccess<PublicBrandingPayload> or RAG markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { PublicBrandingQueryDto } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-dto/public-branding-resolver.dto';
import { mapPublicBrandingToRag } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-mappers/public-branding-resolver-rag.mapper';
import { PublicBrandingResolverQueryService } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-services/public-branding-resolver-query.service';

import type { PublicBrandingPayload } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';
import type { ApiSuccess } from '@/core/types/api-response.types';

/** Query controller preserving exact /api/v1/public/branding endpoint. */
@ApiTags('Public — White-Label Branding')
@Controller('public/branding')
export class PublicBrandingResolverQueryController {
  constructor(private readonly queryService: PublicBrandingResolverQueryService) {}

  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_FORM)
  @RagResponse(mapPublicBrandingToRag)
  @Get()
  @ApiOperation({ summary: 'Resolve verified white-label tenant branding by hostname' })
  @ApiQuery({ name: 'host', required: false, example: 'app.mygym.com' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Custom or default platform branding returned.' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded.' })
  async resolveBranding(
    @Query() query: PublicBrandingQueryDto,
  ): Promise<ApiSuccess<PublicBrandingPayload>> {
    return this.queryService.resolveBranding(query.host);
  }
}
