// RESPONSIBILITY: CQRS write controller for single-job :id lifecycle commands (Rules 12, 44, 48, 75, 83, 103).
// FLOW: HTTP POST/DELETE /:id -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (all @Idempotent).

import {
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminJobsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import { SuperadminJobsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-orchestrator.service';

import type { BackgroundJobWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning dynamic :id mutations (registered after static bulk routes). */
@ApiTags('Superadmin — System Ops Jobs')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/jobs')
export class SuperadminJobsCommandController {
  constructor(private readonly orchestrator: SuperadminJobsOrchestratorService) {}

  /** Retries one FAILED or cancelled background job by UUID. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/retry')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Retry a single failed or cancelled background job' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Job queued for retry.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Job not retryable.' })
  async retryJob(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BackgroundJobWire; requestId: string }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.orchestrator.retryJob(id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Cancels one PENDING background job by setting FAILED + CANCELLED sentinel. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/cancel')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Cancel a single pending (delayed) background job' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Job cancelled.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Job not cancellable.' })
  async cancelJob(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BackgroundJobWire; requestId: string }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.orchestrator.cancelJob(id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Deletes one non-PENDING job row (blocks deleting live PENDING domain events). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Delete a completed, failed, or cancelled background job' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Job deleted.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Pending job cannot be deleted.' })
  async deleteJob(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.orchestrator.deleteJob(id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
