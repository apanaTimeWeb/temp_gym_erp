// RESPONSIBILITY: Thin command HTTP controller for communication automation create, update, and soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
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
  CommAutomationDeleteResponseDto,
  CommAutomationResponseDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-response.dto';
import {
  CreateCommAutomationDto,
  UpdateCommAutomationDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-write.dto';
import { CommAutomationUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-exceptions/manager-communications-automations.exceptions';
import { ManagerCommAutomationsOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-orchestrator.service';

import type {
  CommAutomationDeleteResultWire,
  CommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 3 automation mutations. */
@ApiTags('Manager — Communications Automations')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications/automations')
export class ManagerCommAutomationsCommandController {
  constructor(private readonly orchestrator: ManagerCommAutomationsOrchestratorService) {}

  /** Creates a new branch-scoped communication automation rule. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a branch communication automation rule' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CommAutomationResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Active automation for trigger type already exists.' })
  async createAutomation(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateCommAutomationDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CommAutomationWire; requestId: string }> {
    if (!actor) throw new CommAutomationUnauthenticatedException();
    const result = await this.orchestrator.createAutomation(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an automation rule (toggle enabled, edit template/channel/sendTime). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Automation rule UUID to update.' })
  @ApiOperation({ summary: 'Update a communication automation rule' })
  @ApiResponse({ status: HttpStatus.OK, type: CommAutomationResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Automation rule or template not found.' })
  async updateAutomation(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateCommAutomationDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CommAutomationWire; requestId: string }> {
    if (!actor) throw new CommAutomationUnauthenticatedException();
    const result = await this.orchestrator.updateAutomation(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes an automation rule strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Automation rule UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a communication automation rule' })
  @ApiResponse({ status: HttpStatus.OK, type: CommAutomationDeleteResponseDto })
  async deleteAutomation(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CommAutomationDeleteResultWire; requestId: string }> {
    if (!actor) throw new CommAutomationUnauthenticatedException();
    const result = await this.orchestrator.deleteAutomation(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
