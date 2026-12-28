// RESPONSIBILITY: Thin read-only HTTP controller for communication automations list and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerCommAutomationsFormatQueryDto,
  ManagerCommAutomationsListQueryDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-query.dto';
import { CommAutomationResponseDto } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-response.dto';
import { CommAutomationUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-exceptions/manager-communications-automations.exceptions';
import {
  mapCommAutomationDetailToRag,
  mapCommAutomationsListToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-mappers/manager-communications-automations-rag.mapper';
import { ManagerCommAutomationsQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-query.service';

import type {
  CommAutomationListServiceResult,
  CommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller for branch communication automation rules. */
@ApiTags('Manager — Communications Automations')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications/automations')
export class ManagerCommAutomationsQueryController {
  constructor(private readonly queryService: ManagerCommAutomationsQueryService) {}

  /** Lists paginated branch automation rules returning CommAutomation[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CommAutomationWire[]>(mapCommAutomationsListToRag)
  @Get()
  @ApiOperation({ summary: 'List branch communication automation rules' })
  @ApiResponse({ status: HttpStatus.OK, type: [CommAutomationResponseDto] })
  async fetchAutomations(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerCommAutomationsListQueryDto,
  ): Promise<CommAutomationListServiceResult> {
    if (!actor) throw new CommAutomationUnauthenticatedException();
    return this.queryService.findAllAutomations(query);
  }

  /** Fetches a single automation rule by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CommAutomationWire>(mapCommAutomationDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Automation rule UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch communication automation rule by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: CommAutomationResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Automation rule not found.' })
  async fetchAutomationById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerCommAutomationsFormatQueryDto,
  ): Promise<CommAutomationWire> {
    if (!actor) throw new CommAutomationUnauthenticatedException();
    return this.queryService.findAutomationByIdOrThrow(id);
  }
}
