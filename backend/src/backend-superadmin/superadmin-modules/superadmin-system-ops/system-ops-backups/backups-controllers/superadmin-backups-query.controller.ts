// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/system-ops/backups, /health, /schedule, /:id/download (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminBackupsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-dto/superadmin-backups.dto';
import { SuperadminBackupsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import {
  mapBackupDownloadToRag,
  mapBackupHealthToRag,
  mapBackupScheduleToRag,
  mapBackupsListToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-mappers/superadmin-backups-rag.mapper';
import { SuperadminBackupsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-query.service';

import type {
  BackupDownloadWire,
  BackupHealthWire,
  BackupRecordWire,
  BackupScheduleWire,
  BackupsPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller declaring static routes (/health, /schedule) before dynamic /:id/download. */
@ApiTags('Superadmin — System Ops Backups')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/backups')
export class SuperadminBackupsQueryController {
  constructor(private readonly queryService: SuperadminBackupsQueryService) {}

  /** Returns paginated backup snapshots matching wildcard-safe search and status filters. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapBackupsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated database backup snapshots' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Backups loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listBackups(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminBackupsListQueryDto,
  ): Promise<{ data: BackupRecordWire[]; meta: BackupsPaginationMeta }> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    const { items, meta } = await this.queryService.listBackups(query);
    return { data: items, meta };
  }

  /** Static route BEFORE /:id/download — returns backup posture per active gym and restore history. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapBackupHealthToRag)
  @Get('health')
  @ApiOperation({ summary: 'Get backup health summary by gym and restore test history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Backup health loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getHealth(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<BackupHealthWire> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    return this.queryService.getHealth();
  }

  /** Static route BEFORE /:id/download — returns active global backup schedule or default values. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapBackupScheduleToRag)
  @Get('schedule')
  @ApiOperation({ summary: 'Get global automated backup schedule' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Backup schedule loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getSchedule(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<BackupScheduleWire> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    return this.queryService.getSchedule();
  }

  /** Issues a short-lived private S3 pre-signed download URL when archive is ready (else honest 404). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapBackupDownloadToRag)
  @Get(':id/download')
  @ApiOperation({ summary: 'Get short-lived pre-signed download URL for a completed backup' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pre-signed URL issued.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Snapshot or archive unavailable.' })
  async getDownloadUrl(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BackupDownloadWire> {
    if (!actor) throw new SuperadminBackupsUnauthenticatedException();
    return this.queryService.getDownloadUrl(id);
  }
}
