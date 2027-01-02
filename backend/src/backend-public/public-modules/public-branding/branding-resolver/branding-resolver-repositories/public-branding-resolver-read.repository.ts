// RESPONSIBILITY: Parameterized MASTER_DB read repository resolving verified active custom domains (Rules 16, 21, 92).
// FLOW: PublicBrandingResolverQueryService -> ReadRepository -> MASTER_DB.platform_custom_domains + platform_gyms.

import { Injectable } from '@nestjs/common';

import type { CustomDomainBrandingRow } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';
import type { DataSource } from 'typeorm';

/** Read-only repository isolating SQL away from controllers/services (Rule 0A.2 & 34). */
@Injectable()
export class PublicBrandingResolverReadRepository {
  /** Finds a verified custom domain belonging to an active non-deleted gym. */
  async findVerifiedByHost(
    dataSource: DataSource,
    normalizedHost: string,
  ): Promise<CustomDomainBrandingRow | null> {
    const rows = (await dataSource.query(
      `SELECT d."gym_id", d."domain", d."logo_url", d."primary_color", g."gym_name"
       FROM "platform_custom_domains" d
       INNER JOIN "platform_gyms" g
         ON g."id" = d."gym_id"
        AND g."deleted_at" IS NULL
        AND g."access_status" = 'ACTIVE'
       WHERE LOWER(d."domain") = $1
         AND d."status" = 'VERIFIED'::"plat_domain_status_enum"
         AND d."deleted_at" IS NULL
       LIMIT 1`,
      [normalizedHost],
    )) as CustomDomainBrandingRow[];
    return rows[0] ?? null;
  }
}
