// RESPONSIBILITY: Exposes CQRS read endpoints GET /api/v1/superadmin/affiliates and GET /:id with RAG support (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> Orchestrator -> ApiSuccess + PaginationMeta or text/markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAffiliateListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-list-query.dto';
import {
  mapAffiliateListToRag,
  mapAffiliateToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management-rag.mapper';
import { SuperadminAffiliatesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-query.service';

import type {
  AffiliatePaginatedResult,
  AffiliateWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

/** Query controller matching SUPERADMIN_AFFILIATES_MANAGEMENT_API read routes 1:1. */
@ApiTags('Superadmin — Affiliates Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/affiliates')
export class SuperadminAffiliatesManagementQueryController {
  constructor(private readonly queryService: SuperadminAffiliatesManagementQueryService) {}

  /** Returns filtered, sorted, paginated affiliate partners (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AffiliateWireItem[]>(mapAffiliateListToRag)
  @Get()
  @ApiOperation({
    summary: 'List affiliate partners with search, status, date, and pagination filters',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliates listed successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listAffiliates(
    @Query() query: SuperadminAffiliateListQueryDto,
  ): Promise<AffiliatePaginatedResult> {
    return this.queryService.listAffiliates(query);
  }

  /** Returns a single affiliate partner with masked payout metadata (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AffiliateWireItem>(mapAffiliateToRag)
  @Get(':id')
  @ApiOperation({ summary: 'Get single affiliate partner by UUID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliate loaded successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID format.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Affiliate partner not found.' })
  async getAffiliate(@Param('id', ParseUUIDPipe) id: string): Promise<AffiliateWireItem> {
    return this.queryService.getAffiliate(id);
  }
}
