// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/affiliates/payout-history with RAG support (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess + PaginationMeta or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAffiliatePayoutHistoryQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-dto/superadmin-affiliates-payout-history-query.dto';
import { SuperadminPayoutHistoryUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-exceptions/superadmin-affiliates-payout-history.exceptions';
import { mapPayoutHistoryListToRag } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-mappers/superadmin-affiliates-payout-history-rag.mapper';
import { SuperadminAffiliatesPayoutHistoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-services/superadmin-affiliates-payout-history-query.service';

import type {
  AffiliatePayoutWireItem,
  PayoutHistoryPaginatedResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/**
 * Query controller matching SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API 1:1.
 * MUST be registered in SuperadminAffiliatesModule BEFORE AffiliatesManagementModule so
 * static /payout-history never collides with parameterized /:id.
 */
@ApiTags('Superadmin — Affiliates Payout History')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/affiliates')
export class SuperadminAffiliatesPayoutHistoryQueryController {
  constructor(private readonly queryService: SuperadminAffiliatesPayoutHistoryQueryService) {}

  /** Returns filtered, sorted, paginated affiliate payout history ledger (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AffiliatePayoutWireItem[]>(mapPayoutHistoryListToRag)
  @Get('payout-history')
  @ApiOperation({
    summary: 'List affiliate payout history ledger with search, status, and pagination',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliate payout history loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listPayoutHistory(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminAffiliatePayoutHistoryQueryDto,
  ): Promise<PayoutHistoryPaginatedResult> {
    if (!actor) {
      throw new SuperadminPayoutHistoryUnauthenticatedException();
    }
    return this.queryService.listPayoutHistory(query);
  }
}
