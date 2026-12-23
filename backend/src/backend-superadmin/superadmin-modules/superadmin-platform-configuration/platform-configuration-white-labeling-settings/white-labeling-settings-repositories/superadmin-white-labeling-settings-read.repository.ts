// RESPONSIBILITY: Parameterized MASTER_DB read queries joining platform_custom_domains with platform_gyms.gym_name (Rules 0A.2, 17, 75).
// FLOW: QueryService/Orchestrator -> SuperadminWhiteLabelReadRepository -> CustomDomainModel.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { WHITE_LABEL_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.constants';
import {
  escapeLikePattern,
  normalizeDomainSearch,
  toDbStatusFilterValues,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';
import { SuperadminWhiteLabelMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-mappers/superadmin-white-labeling-settings.mapper';

import type { CustomDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';
import type {
  RawCustomDomainRow,
  WhiteLabelStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository joining active platform_gyms strictly for gym_name (zero PII). */
@Injectable()
export class SuperadminWhiteLabelReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists active white-label domains filtered by wildcard-safe search and status enum. */
  async listDomains(filters: {
    search?: string;
    status?: WhiteLabelStatusFilter;
  }): Promise<CustomDomainModel[]> {
    const ds = await this.masterDb.getDataSource();
    const search = normalizeDomainSearch(filters.search);
    const dbStatuses = toDbStatusFilterValues(filters.status);
    const conditions: string[] = ['d."deleted_at" IS NULL', 'g."deleted_at" IS NULL'];
    const params: unknown[] = [];

    if (search) {
      params.push(`%${escapeLikePattern(search)}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(g."gym_name") LIKE $${idx}::text ESCAPE '\\' OR LOWER(d."domain") LIKE $${idx}::text ESCAPE '\\')`,
      );
    }
    if (dbStatuses) {
      params.push([...dbStatuses]);
      conditions.push(`d."status"::text = ANY($${params.length}::text[])`);
    }
    params.push(WHITE_LABEL_LIMITS.MAX_LIST_ROWS);

    const raw: unknown = await ds.query(
      `SELECT
         d."id",
         d."gym_id",
         g."gym_name",
         d."domain",
         d."status",
         d."ssl_status",
         d."logo_url",
         d."primary_color",
         d."verified_at",
         d."created_at"
       FROM "platform_custom_domains" d
       INNER JOIN "platform_gyms" g ON g."id" = d."gym_id"
       WHERE ${conditions.join(' AND ')}
       ORDER BY d."created_at" DESC, d."id" DESC
       LIMIT $${params.length}::int`,
      params,
    );
    return extractReturningRows<RawCustomDomainRow>(raw).map((row) =>
      SuperadminWhiteLabelMapper.toDomain(row),
    );
  }

  /** Fetches one active custom domain joined with its gym name (supports transactional EntityManager). */
  async findActiveById(
    domainId: string,
    manager?: EntityManager,
  ): Promise<CustomDomainModel | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT
         d."id",
         d."gym_id",
         g."gym_name",
         d."domain",
         d."status",
         d."ssl_status",
         d."logo_url",
         d."primary_color",
         d."verified_at",
         d."created_at"
       FROM "platform_custom_domains" d
       INNER JOIN "platform_gyms" g ON g."id" = d."gym_id"
       WHERE d."id" = $1::uuid AND d."deleted_at" IS NULL AND g."deleted_at" IS NULL
       LIMIT 1`,
      [domainId],
    );
    const first = extractReturningRows<RawCustomDomainRow>(raw)[0];
    return first ? SuperadminWhiteLabelMapper.toDomain(first) : null;
  }
}
