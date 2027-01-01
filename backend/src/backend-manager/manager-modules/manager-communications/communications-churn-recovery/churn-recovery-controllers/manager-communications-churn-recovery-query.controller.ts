// RESPONSIBILITY: Thin read-only HTTP controller for churned members list and churn KPIs with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ChurnedMembersQueryDto,
  ChurnRecoveryFormatQueryDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-query.dto';
import {
  ChurnedMemberResponseDto,
  ChurnKpiResponseDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-response.dto';
import { ChurnRecoveryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-exceptions/manager-communications-churn-recovery.exceptions';
import {
  mapChurnedMembersToRag,
  mapChurnKpisToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-mappers/manager-communications-churn-recovery-rag.mapper';
import { ManagerCommChurnRecoveryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-query.service';

import type {
  ChurnedMembersListServiceResult,
  ChurnedMemberWire,
  ChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning churned-members and churn-kpis routes 1:1. */
@ApiTags('Manager — Communications Churn Recovery')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications')
export class ManagerCommChurnRecoveryQueryController {
  constructor(private readonly queryService: ManagerCommChurnRecoveryQueryService) {}

  /** Lists churned members returning direct ChurnedMember[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ChurnedMemberWire[]>(mapChurnedMembersToRag)
  @Get('churned-members')
  @ApiOperation({ summary: 'List churned and recovered members for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: [ChurnedMemberResponseDto] })
  async fetchChurnedMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ChurnedMembersQueryDto,
  ): Promise<ChurnedMembersListServiceResult> {
    if (!actor) throw new ChurnRecoveryUnauthenticatedException();
    return this.queryService.findChurnedMembers(query);
  }

  /** Fetches churn recovery KPI summary computed from tenant-scoped rows (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ChurnKpiWire>(mapChurnKpisToRag)
  @Get('churn-kpis')
  @ApiOperation({ summary: 'Fetch churn recovery KPI metrics for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: ChurnKpiResponseDto })
  async fetchChurnKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ChurnRecoveryFormatQueryDto,
  ): Promise<ChurnKpiWire> {
    if (!actor) throw new ChurnRecoveryUnauthenticatedException();
    return this.queryService.getChurnKpis();
  }
}
