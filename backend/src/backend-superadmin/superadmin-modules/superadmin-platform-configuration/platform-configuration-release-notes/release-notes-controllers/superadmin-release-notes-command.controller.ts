// RESPONSIBILITY: CQRS write controller for /api/v1/superadmin/release-notes (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP POST/PATCH/DELETE -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent).

import {
  Body,
  Controller,
  Delete,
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

import { SuperadminReleaseNoteCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-dto/superadmin-release-notes-create.dto';
import { SuperadminReleaseNoteUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-dto/superadmin-release-notes-update.dto';
import { SuperadminReleaseNoteUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { SuperadminReleaseNotesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-orchestrator.service';

import type { ReleaseNoteWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing durable UUIDv4 Idempotency-Key across release-note mutations. */
@ApiTags('Superadmin — Platform Release Notes')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/release-notes')
export class SuperadminReleaseNotesCommandController {
  constructor(private readonly orchestrator: SuperadminReleaseNotesOrchestratorService) {}

  /** Creates and optionally publishes one release note idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create and optionally publish a release note' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Release note created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate version tag.' })
  async createNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminReleaseNoteCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ReleaseNoteWire; requestId: string }> {
    if (!actor) throw new SuperadminReleaseNoteUnauthenticatedException();
    const result = await this.orchestrator.createNote(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Updates one release note idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a release note' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Release note updated.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Release note not found.' })
  async updateNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminReleaseNoteUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ReleaseNoteWire; requestId: string }> {
    if (!actor) throw new SuperadminReleaseNoteUnauthenticatedException();
    const result = await this.orchestrator.updateNote(id, dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes one release note returning data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Soft-delete a release note' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Release note soft-deleted (data: null).' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Release note not found.' })
  async deleteNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminReleaseNoteUnauthenticatedException();
    const result = await this.orchestrator.deleteNote(id, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
