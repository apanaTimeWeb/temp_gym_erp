// RESPONSIBILITY: Parameterized TENANT_DB read queries for communication automations list, detail, and template verification (Rules 7, 70, 92).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (strictly gym_id + branch_id scoped).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { AUTOMATION_SORT_COLUMN_MAP } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';
import { CommunicationAutomationEntity } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

import type { CommAutomationListFilterInput } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository enforcing dual-layer gym_id + branch_id isolation and statement_timeout reset. */
@Injectable()
export class ManagerCommAutomationsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated, filtered, and allowlist-sorted automations scoped to (gymId, branchId). */
  async findPaginated(
    input: CommAutomationListFilterInput,
  ): Promise<{ entities: CommunicationAutomationEntity[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['a."gym_id" = $1::uuid', 'a."branch_id" = $2::uuid', 'a."deleted_at" IS NULL'];

    if (input.type !== undefined) {
      params.push(input.type);
      where.push(`a."trigger_event" = $${params.length}`);
    }
    if (input.channel !== undefined) {
      params.push(input.channel);
      where.push(`a."channel" = $${params.length}::"comm_auto_channel_enum"`);
    }
    if (input.enabled !== undefined) {
      params.push(input.enabled);
      where.push(`a."is_enabled" = $${params.length}::boolean`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = AUTOMATION_SORT_COLUMN_MAP[input.sortKey] ?? 'a."trigger_event"';
    const orderDir = input.sortDir === 'desc' ? 'DESC' : 'ASC';

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "communication_automations" a WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { entities: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const idRows = extractReturningRows<{ id: string }>(
        await runner.query(
          `SELECT a."id" FROM "communication_automations" a WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, a."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      const ids = idRows.map((r) => r.id);
      if (ids.length === 0) return { entities: [], total };

      const entities = await ds
        .getRepository(CommunicationAutomationEntity)
        .createQueryBuilder('a')
        .where('a.gymId = :gymId', { gymId: input.gymId })
        .andWhere('a.branchId = :branchId', { branchId: input.branchId })
        .andWhere('a.deletedAt IS NULL')
        .andWhere('a.id IN (:...ids)', { ids })
        .getMany();
      const orderMap = new Map(ids.map((id, pos) => [id, pos]));
      entities.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      return { entities, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one non-deleted automation rule strictly scoped to (gymId, branchId). */
  async findById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<CommunicationAutomationEntity | null> {
    const repo = manager
      ? manager.getRepository(CommunicationAutomationEntity)
      : (await this.tenantDbManager.getCurrentTenantDataSource()).getRepository(CommunicationAutomationEntity);
    return repo.findOne({ where: { id, gymId, branchId } });
  }

  /** Verifies an optional campaign template exists and belongs to the caller's gym/branch inside TX. */
  async doesTemplateExistInScope(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    templateId: string,
  ): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "campaign_templates"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid
         AND ("branch_id" IS NULL OR "branch_id" = $3::uuid)
         AND "deleted_at" IS NULL
       LIMIT 1`,
      [templateId, gymId, branchId],
    );
    return extractReturningRows<{ id: string }>(raw).length > 0;
  }
}
