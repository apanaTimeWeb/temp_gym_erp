// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/admin/campaigns/{audiences,templates,recipients} with RAG projection (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CampaignRecipientsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-dto/admin-communication-whatsapp-campaigns-query.dto';
import {
  CampaignAudienceResponseDto,
  CampaignRecipientsDataResponseDto,
  CampaignTemplateResponseDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-dto/admin-communication-whatsapp-campaigns-response.dto';
import { CampaignsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-exceptions/admin-communication-whatsapp-campaigns.exceptions';
import { mapCampaignRecipientsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-mappers/admin-communication-whatsapp-campaigns-rag.mapper';
import { AdminCommCampaignsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-services/admin-communication-whatsapp-campaigns-query.service';

import type {
  CampaignAudiencesResult,
  CampaignRecipientsPayload,
  CampaignRecipientsResult,
  CampaignTemplatesResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning strictly 3 campaign preview GET endpoints. */
@ApiTags('Admin — Communication WhatsApp Campaigns')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/campaigns')
export class AdminCommCampaignsQueryController {
  constructor(private readonly queryService: AdminCommCampaignsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('audiences')
  @ApiOperation({ summary: 'List canonical campaign audience segments with live member counts' })
  @ApiResponse({ status: HttpStatus.OK, type: [CampaignAudienceResponseDto] })
  async fetchAudiences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<CampaignAudiencesResult> {
    if (!actor) throw new CampaignsUnauthenticatedException();
    return this.queryService.fetchAudiences();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('templates')
  @ApiOperation({ summary: 'List active WhatsApp/SMS/email message templates for caller gym' })
  @ApiResponse({ status: HttpStatus.OK, type: [CampaignTemplateResponseDto] })
  async fetchTemplates(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<CampaignTemplatesResult> {
    if (!actor) throw new CampaignsUnauthenticatedException();
    return this.queryService.fetchTemplates();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CampaignRecipientsPayload>(mapCampaignRecipientsToRag)
  @Get('recipients')
  @ApiOperation({ summary: 'List paginated PII-masked campaign recipients for an audience segment' })
  @ApiResponse({ status: HttpStatus.OK, type: CampaignRecipientsDataResponseDto })
  async fetchRecipients(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: CampaignRecipientsQueryDto,
  ): Promise<CampaignRecipientsResult> {
    if (!actor) throw new CampaignsUnauthenticatedException();
    return this.queryService.fetchRecipients(query);
  }
}
