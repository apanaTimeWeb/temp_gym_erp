// RESPONSIBILITY: CQRS write controller for PATCH /schedule, POST /trigger, POST /:id/restore (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP command -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent).

import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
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

import {
  SuperadminBackupsRestoreDto,
  SuperadminBackupsUpdateScheduleDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-dto/superadmin-backups.dto';
import { SuperadminBackupsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import { SuperadminBackupsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-orchestrator.service';

import type { BackupScheduleWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key across all 3 backup mutations. */
@ApiTags('Superadmin — System Ops Backups')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/backups')
export class SuperadminBackupsCommandController {
  constructor(private readonly orchestrator: SuperadminBackupsOrchestratorService) {}

  /** Updates or initializes the single global automated backup schedule. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('schedule')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update global automated backup schedule' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Schedule updated.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async updateSchedule(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminBackupsUpdateScheduleDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BackupScheduleWire; requestId: string }> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    const result = await this.orchestrator.updateSchedule(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Queues an asynchronous global database backup snapshot (202 Accepted). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('trigger')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Queue manual global backup snapshot' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, description: 'Backup snapshot queued.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async triggerBackup(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    const result = await this.orchestrator.triggerBackup(key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Queues an asynchronous restore request for one completed snapshot (202 Accepted). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post(':id/restore')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Queue restore run for a completed backup snapshot' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, description: 'Restore request queued.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Snapshot not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Snapshot not ready or key mismatch.' })
  async restoreBackup(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminBackupsRestoreDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    const result = await this.orchestrator.restoreBackup(id, key ?? altKey, dto.confirmationPhrase);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
