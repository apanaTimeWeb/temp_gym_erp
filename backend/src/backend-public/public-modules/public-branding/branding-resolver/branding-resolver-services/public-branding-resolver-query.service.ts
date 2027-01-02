// RESPONSIBILITY: Query service resolving verified white-label branding with real requestId and safe default fallback (Rule 11).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> ApiSuccess<PublicBrandingPayload>.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  DEFAULT_PUBLIC_BRANDING,
  PUBLIC_BRANDING_MESSAGES,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-constants/public-branding-resolver.constants';
import {
  isValidHostname,
  normalizeHostname,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-domain/public-branding-resolver.domain';
import { PublicBrandingResolverMapper } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-mappers/public-branding-resolver.mapper';
import { PublicBrandingResolverReadRepository } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-repositories/public-branding-resolver-read.repository';

import type { PublicBrandingPayload } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';
import type { ApiSuccess } from '@/core/types/api-response.types';

/** Read service for public white-label hostname resolution. */
@Injectable()
export class PublicBrandingResolverQueryService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: PublicBrandingResolverReadRepository,
  ) {}

  async resolveBranding(rawHost: string | undefined): Promise<ApiSuccess<PublicBrandingPayload>> {
    const requestId = this.tenantContext.getRequestId();
    const host = normalizeHostname(rawHost);
    if (!host || !isValidHostname(host)) {
      return {
        success: true,
        message: PUBLIC_BRANDING_MESSAGES.DEFAULT_RETURNED,
        data: DEFAULT_PUBLIC_BRANDING,
        requestId,
      };
    }

    const ds = await this.masterDb.getDataSource();
    const match = await this.readRepo.findVerifiedByHost(ds, host);
    if (!match) {
      return {
        success: true,
        message: PUBLIC_BRANDING_MESSAGES.DEFAULT_RETURNED,
        data: DEFAULT_PUBLIC_BRANDING,
        requestId,
      };
    }

    return {
      success: true,
      message: PUBLIC_BRANDING_MESSAGES.CUSTOM_RESOLVED,
      data: PublicBrandingResolverMapper.toCustomBranding(match),
      requestId,
    };
  }
}
