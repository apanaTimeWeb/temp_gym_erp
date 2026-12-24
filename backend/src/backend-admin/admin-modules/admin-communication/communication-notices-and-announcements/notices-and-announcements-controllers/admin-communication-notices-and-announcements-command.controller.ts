// RESPONSIBILITY: Thin command controller for POST/PATCH/DELETE/pin announcements enforcing Rule 103 UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess.

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AnnouncementResponseDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-response.dto';
import { UpsertAnnouncementDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-write.dto';
import { AnnouncementsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import { AdminCommNoticesOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-orchestrator.service';

import type {
  AnnouncementDeleteResult,
  AnnouncementSingleResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller owning strictly mutating routes under `/api/v1/admin/announcements`. */
@ApiTags('Admin — Communication Announcements')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/announcements')
export class AdminCommNoticesCommandController {
  constructor(private readonly orchestrator: AdminCommNoticesOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a gym- or branch-scoped announcement' })
  @ApiResponse({ status: HttpStatus.CREATED, type: AnnouncementResponseDto })
  async create(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpsertAnnouncementDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AnnouncementSingleResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    const result = await this.orchestrator.create(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update an existing announcement' })
  @ApiResponse({ status: HttpStatus.OK, type: AnnouncementResponseDto })
  async update(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpsertAnnouncementDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AnnouncementSingleResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    const result = await this.orchestrator.update(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete an announcement (data: null)' })
  @ApiResponse({ status: HttpStatus.OK })
  async remove(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AnnouncementDeleteResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    const result = await this.orchestrator.remove(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/pin')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Toggle announcement pinned flag atomically under FOR UPDATE' })
  @ApiResponse({ status: HttpStatus.OK, type: AnnouncementResponseDto })
  async togglePin(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AnnouncementSingleResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    const result = await this.orchestrator.togglePin(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
