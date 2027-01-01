// RESPONSIBILITY: Read-only query service for WhatsApp campaign audiences, templates, and PII-masked recipients with tenant-scoped Redis cache.
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo / RecipientRepo -> Mapper -> ApiResponse.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  CAMPAIGNS_CACHE_CONFIG,
  CAMPAIGNS_MESSAGES,
  CAMPAIGNS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';
import {
  CampaignsBranchNotFoundException,
  CampaignsInvalidIdException,
  CampaignsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-exceptions/admin-communication-whatsapp-campaigns.exceptions';
import {
  mapAudiences,
  mapRecipientRow,
  mapTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-mappers/admin-communication-whatsapp-campaigns.mapper';
import { AdminCommCampaignsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-read.repository';
import { AdminCommCampaignsRecipientRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-recipient.repository';

import type { CampaignRecipientsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-dto/admin-communication-whatsapp-campaigns-query.dto';
import type {
  CampaignAudienceDto,
  CampaignAudiencesResult,
  CampaignRecipientsResult,
  CampaignTemplateDto,
  CampaignTemplatesResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';

/** Read-only query service (`3/7` core slots consumed by module; zero mutations/outbound sends). */
@Injectable()
export class AdminCommCampaignsQueryService {
  private readonly logger = new Logger(AdminCommCampaignsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminCommCampaignsReadRepository,
    private readonly recipientRepo: AdminCommCampaignsRecipientRepository,
  ) {}

  async fetchAudiences(): Promise<CampaignAudiencesResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const cacheKey = this.redisCache.buildKey(CAMPAIGNS_CACHE_CONFIG.NAMESPACE, gymId, 'audiences');
      const cached = await this.redisCache.get<CampaignAudienceDto[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: CAMPAIGNS_MESSAGES.AUDIENCES_FETCHED, data: cached.value, requestId };
      }
      const data = mapAudiences(await this.readRepo.countAudiences(gymId));
      await this.redisCache.set(cacheKey, data, CAMPAIGNS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: CAMPAIGNS_MESSAGES.AUDIENCES_FETCHED, data, requestId };
    } catch (error) {
      this.logger.error(`Campaign audiences failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new CampaignsQueryFailedException();
    }
  }

  async fetchTemplates(): Promise<CampaignTemplatesResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const cacheKey = this.redisCache.buildKey(CAMPAIGNS_CACHE_CONFIG.NAMESPACE, gymId, 'templates');
      const cached = await this.redisCache.get<CampaignTemplateDto[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: CAMPAIGNS_MESSAGES.TEMPLATES_FETCHED, data: cached.value, requestId };
      }
      const rows = await this.readRepo.listActiveTemplates(gymId);
      const data = rows.map(mapTemplateRow);
      await this.redisCache.set(cacheKey, data, CAMPAIGNS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: CAMPAIGNS_MESSAGES.TEMPLATES_FETCHED, data, requestId };
    } catch (error) {
      this.logger.error(`Campaign templates failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new CampaignsQueryFailedException();
    }
  }

  async fetchRecipients(query: CampaignRecipientsQueryDto): Promise<CampaignRecipientsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branchId = query.branchId && query.branchId.toUpperCase() !== 'ALL' ? query.branchId : undefined;
      if (branchId && !CAMPAIGNS_PATTERNS.UUID.test(branchId)) throw new CampaignsInvalidIdException();
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new CampaignsBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        CAMPAIGNS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `recip:${query.audienceId}:${branchId ?? 'ALL'}:${query.page}:${query.limit}`,
      );
      const cached = await this.redisCache.get<{ data: CampaignRecipientsResult['data']; meta: CampaignRecipientsResult['meta'] }>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: CAMPAIGNS_MESSAGES.RECIPIENTS_FETCHED, ...cached.value, requestId };
      }
      const { rows, total } = await this.recipientRepo.findRecipients({
        gymId,
        audienceId: query.audienceId,
        branchId,
        page: query.page,
        limit: query.limit,
      });
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const payload = {
        data: { recipients: rows.map(mapRecipientRow) },
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
      await this.redisCache.set(cacheKey, payload, CAMPAIGNS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: CAMPAIGNS_MESSAGES.RECIPIENTS_FETCHED, ...payload, requestId };
    } catch (error) {
      if (error instanceof CampaignsInvalidIdException || error instanceof CampaignsBranchNotFoundException) throw error;
      this.logger.error(`Campaign recipients failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new CampaignsQueryFailedException();
    }
  }
}
