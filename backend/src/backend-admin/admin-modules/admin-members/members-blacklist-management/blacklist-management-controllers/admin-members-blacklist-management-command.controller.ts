// RESPONSIBILITY: Thin command controller for blacklist add, remove, toggle, and propagate mutations (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, Param, Patch, Post, Res, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { BlacklistedMemberResponseDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-response.dto';
import { CreateBlacklistEntryDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-write.dto';
import { BlacklistUnauthenticatedException } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import { AdminMembersBlacklistManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-orchestrator.service';

import type { BlacklistedMemberWire } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 blacklist mutations. */
@ApiTags('Admin — Member Blacklist')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/blacklist')
export class AdminMembersBlacklistManagementCommandController {
  constructor(private readonly orchestrator: AdminMembersBlacklistManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Add a gym member to the blacklist' })
  @ApiResponse({ status: HttpStatus.CREATED, type: BlacklistedMemberResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Already blacklisted or idempotency mismatch.' })
  async addToBlacklist(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateBlacklistEntryDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BlacklistedMemberWire; requestId: string }> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    const result = await this.orchestrator.addToBlacklist(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id/remove')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Blacklist entry UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Remove (soft-delete) a blacklist entry' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Entry removed (data: null).' })
  async removeFromBlacklist(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    const result = await this.orchestrator.removeFromBlacklist(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/propagate')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Blacklist entry UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Propagate a branch-specific blacklist entry to GLOBAL scope' })
  @ApiResponse({ status: HttpStatus.OK, type: BlacklistedMemberResponseDto })
  async propagateToAllBranches(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BlacklistedMemberWire; requestId: string }> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    const result = await this.orchestrator.propagateToAllBranches(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Blacklist entry UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Toggle active status of a blacklist entry' })
  @ApiResponse({ status: HttpStatus.OK, type: BlacklistedMemberResponseDto })
  async toggleBlacklist(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: BlacklistedMemberWire; requestId: string }> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    const result = await this.orchestrator.toggleBlacklist(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
