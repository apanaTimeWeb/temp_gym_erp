// RESPONSIBILITY: CQRS write controller for static bulk/batch job mutations (Rules 12, 44, 48, 75, 83, 103).
// FLOW: HTTP POST -> RolesGuard(SUPERADMIN) -> BulkOrchestrator -> ApiSuccess (registered BEFORE :id item controller).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminJobsBulkIdsDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-dto/superadmin-jobs.dto';
import { SuperadminJobsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import { SuperadminJobsBulkOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-bulk-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning static batch routes BEFORE dynamic :id routes (all @Idempotent). */
@ApiTags('Superadmin — System Ops Jobs')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/jobs')
export class SuperadminJobsBulkCommandController {
  constructor(private readonly bulkOrchestrator: SuperadminJobsBulkOrchestratorService) {}

  /** Retries all non-cancelled FAILED outbox rows. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('retry-all')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Retry all non-cancelled failed background jobs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Failed jobs queued for retry.' })
  async retryAll(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { queuedCount: number }; requestId: string }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.bulkOrchestrator.retryAll(key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Deletes all completed (PUBLISHED) job history rows. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('clear-completed')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Clear completed (PUBLISHED) background job history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Completed jobs cleared.' })
  async clearCompleted(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: { affectedCount: number };
    requestId: string;
  }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.bulkOrchestrator.clearCompleted(key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Retries selected FAILED or cancelled job IDs. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('bulk-retry')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Bulk retry selected failed or cancelled background jobs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Selected failed jobs queued.' })
  async bulkRetry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminJobsBulkIdsDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: { affectedCount: number };
    requestId: string;
  }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.bulkOrchestrator.bulkRetry(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Deletes selected non-PENDING job IDs safely. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('bulk-delete')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Bulk delete selected non-pending background jobs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Selected non-pending jobs deleted.' })
  async bulkDelete(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminJobsBulkIdsDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: { affectedCount: number };
    requestId: string;
  }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    const result = await this.bulkOrchestrator.bulkDelete(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
