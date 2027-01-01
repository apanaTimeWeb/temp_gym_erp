// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/data-export/requests enforcing Rule 103 UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103, 110).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> 202 Accepted ApiSuccess.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { DataExportQueuedResponseDto } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-dto/admin-data-export-requests-response.dto';
import { CreateDataExportRequestDto } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-dto/admin-data-export-requests-write.dto';
import { DataExportUnauthenticatedException } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-exceptions/admin-data-export-requests.exceptions';
import { AdminDataExportRequestsOrchestratorService } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-services/admin-data-export-requests-orchestrator.service';

import type { DataExportQueuedResult } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/data-export/requests`. */
@ApiTags('Admin — Data Export Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/data-export')
export class AdminDataExportRequestsCommandController {
  constructor(private readonly orchestrator: AdminDataExportRequestsOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('requests')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Enqueue an async tenant data export job (48h expiry, private storage)' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, type: DataExportQueuedResponseDto })
  async createExportRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateDataExportRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DataExportQueuedResult> {
    if (!actor) throw new DataExportUnauthenticatedException();
    const result = await this.orchestrator.createExportRequest(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
