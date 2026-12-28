// RESPONSIBILITY: Thin command HTTP controller for grievance create, update, resolve, and soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  GrievanceDeleteResponseDto,
  GrievanceTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-response.dto';
import {
  CreateGrievanceTicketDto,
  ResolveGrievanceTicketDto,
  UpdateGrievanceTicketDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-write.dto';
import { GrievanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-exceptions/manager-grievance-resolution.exceptions';
import { ManagerGrievanceResolutionOrchestratorService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-orchestrator.service';

import type {
  GrievanceDeleteResultWire,
  GrievanceTicketWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 grievance mutations. */
@ApiTags('Manager — Grievance Resolution')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/grievance')
export class ManagerGrievanceResolutionCommandController {
  constructor(private readonly orchestrator: ManagerGrievanceResolutionOrchestratorService) {}

  /** Logs a new member grievance ticket in the authenticated manager's branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Log a new member grievance ticket' })
  @ApiResponse({ status: HttpStatus.CREATED, type: GrievanceTicketResponseDto })
  async createGrievance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateGrievanceTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: GrievanceTicketWire; requestId: string }> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    const result = await this.orchestrator.createGrievance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Atomically resolves and closes an open/resolving/investigating grievance ticket with a note. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/resolve')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Grievance ticket UUID to resolve and close.' })
  @ApiOperation({ summary: 'Resolve and close a grievance ticket with a resolution note' })
  @ApiResponse({ status: HttpStatus.OK, type: GrievanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is already resolved or closed.' })
  async resolveGrievance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: ResolveGrievanceTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: GrievanceTicketWire; requestId: string }> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    const result = await this.orchestrator.resolveGrievance(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an active grievance ticket (e.g. OPEN -> RESOLVING). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Grievance ticket UUID to update.' })
  @ApiOperation({ summary: 'Update an active grievance ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: GrievanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is closed or transition is invalid.' })
  async updateGrievance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateGrievanceTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: GrievanceTicketWire; requestId: string }> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    const result = await this.orchestrator.updateGrievance(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a grievance ticket strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Grievance ticket UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a grievance ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: GrievanceDeleteResponseDto })
  async deleteGrievance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: GrievanceDeleteResultWire; requestId: string }> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    const result = await this.orchestrator.deleteGrievance(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
