// RESPONSIBILITY: Exposes CQRS write endpoint POST /api/v1/landing/contact (Rules 12, 44, 48, 103, 116).
// FLOW: HTTP POST -> RateLimitTier(PUBLIC_FORM) -> Idempotency-Key -> Orchestrator -> strict ApiSuccess<null>.

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { PublicLandingContactCreateDto } from '@/backend-public/public-modules/public-landing/landing-contact/contact-dto/public-landing-contact-create.dto';
import { PublicLandingContactOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-contact/contact-services/public-landing-contact-orchestrator.service';

import type { Response } from 'express';

/**
 * Command controller handling unauthenticated public landing contact submissions.
 * Matches frontend PublicLandingContactUrlConfig & PublicLandingNullApiResponseSchema 1:1.
 */
@ApiTags('Public Landing — Contact')
@Controller('landing/contact')
export class PublicLandingContactCommandController {
  constructor(private readonly orchestrator: PublicLandingContactOrchestratorService) {}

  /** Persists a new contact inquiry idempotently and returns strict `{ success: true, message, data: null, requestId }`. */
  @Public()
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_FORM)
  @Post()
  @ApiOperation({ summary: 'Submit a public landing contact inquiry' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Contact inquiry recorded.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation or Idempotency-Key error.',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Rate limit exceeded.',
  })
  async createContact(
    @Body() dto: PublicLandingContactCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const result = await this.orchestrator.submitContact(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
