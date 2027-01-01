// RESPONSIBILITY: CQRS read service returning paginated tenant migration rollout history (Rules 75, 94, 113).
// FLOW: QueryController -> SuperadminMigrationsQueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { MIGRATIONS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';
import { SuperadminMigrationsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-mappers/superadmin-migrations.mapper';
import { SuperadminMigrationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-read.repository';

import type { SuperadminMigrationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-dto/superadmin-migrations.dto';
import type {
  MigrationLogWire,
  MigrationsPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

/** Read service returning `{ data, meta, message }` matching ResponseInterceptor & FE Zod array contract. */
@Injectable()
export class SuperadminMigrationsQueryService {
  constructor(private readonly readRepo: SuperadminMigrationsReadRepository) {}

  /** Lists paginated schema migration rollout runs with sanitized summaries. */
  async listRuns(
    query: SuperadminMigrationsListQueryDto,
  ): Promise<{ data: MigrationLogWire[]; meta: MigrationsPaginationMeta; message: string }> {
    const page = query.page ?? 1;
    const limit = Math.min(
      query.limit ?? MIGRATIONS_LIMITS.DEFAULT_PAGE_SIZE,
      MIGRATIONS_LIMITS.MAX_PAGE_SIZE,
    );
    const { items, total } = await this.readRepo.listRuns({
      page,
      limit,
      status: query.status,
    });
    const baseMeta = buildPaginationMeta(total, page, limit);
    const totalPages = Math.max(1, baseMeta.totalPages);
    return {
      data: items.map((row) => SuperadminMigrationsMapper.toLogWire(row)),
      meta: {
        ...baseMeta,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      message: 'Migration history loaded.',
    };
  }
}
