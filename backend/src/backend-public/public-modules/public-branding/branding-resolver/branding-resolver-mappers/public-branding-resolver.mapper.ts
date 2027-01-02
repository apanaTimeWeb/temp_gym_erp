// RESPONSIBILITY: Pure mapper transforming MASTER_DB custom domain rows into sanitized PublicBrandingPayload.
// FLOW: QueryService -> PublicBrandingResolverMapper -> Controller -> ApiSuccess<PublicBrandingPayload>.

import { PUBLIC_BRANDING_DEFAULTS } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-constants/public-branding-resolver.constants';
import {
  sanitizeLogoUrl,
  sanitizePrimaryColor,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-domain/public-branding-resolver.domain';

import type {
  CustomDomainBrandingRow,
  PublicBrandingPayload,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';

/** Pure mapper sanitizing logo URLs and primary hex colors. */
export class PublicBrandingResolverMapper {
  static toCustomBranding(row: CustomDomainBrandingRow): PublicBrandingPayload {
    return {
      isCustomDomain: true,
      gymId: row.gym_id,
      gymName: row.gym_name?.trim() || PUBLIC_BRANDING_DEFAULTS.GYM_NAME,
      domain: row.domain,
      logoUrl: sanitizeLogoUrl(row.logo_url),
      primaryColor: sanitizePrimaryColor(row.primary_color),
    };
  }
}
