// RESPONSIBILITY: Thin read-only HTTP controller for campaign audience segments with RAG projection (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<CommRecipientWire[]> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SegmentRecipientsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-query.dto';
import { CommRecipientResponseDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-response.dto';
import { ComposeUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-exceptions/manager-communications-compose.exceptions';
import { mapSegmentRecipientsToRag } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-mappers/manager-communications-compose-rag.mapper';
import { ManagerCommComposeQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-query.service';

import type {
  CommRecipientWire,
  SegmentRecipientsListResult,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/communications/segments/:segment 1:1. */
@ApiTags('Manager — Communications Compose')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications/segments')
export class ManagerCommComposeQueryController {
  constructor(private readonly queryService: ManagerCommComposeQueryService) {}

  /** Lists recipients belonging to the requested audience segment (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CommRecipientWire[]>(mapSegmentRecipientsToRag)
  @Get(':segment')
  @ApiParam({ name: 'segment', description: 'all_active | expiring_7_days | expiring_30_days | expired | pending_payment | custom' })
  @ApiOperation({ summary: 'List recipients for a saved communication audience segment' })
  @ApiResponse({ status: HttpStatus.OK, type: [CommRecipientResponseDto] })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported audience segment code.' })
  async fetchSegmentRecipients(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('segment') segment: string,
    @Query() query: SegmentRecipientsQueryDto,
  ): Promise<SegmentRecipientsListResult> {
    if (!actor) throw new ComposeUnauthenticatedException();
    return this.queryService.findSegmentRecipients(segment, query);
  }
}
