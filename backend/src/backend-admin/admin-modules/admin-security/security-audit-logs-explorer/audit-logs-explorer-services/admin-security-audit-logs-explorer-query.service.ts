// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/audit-logs{,/:id,/kpis,/actors} with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Redacted Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  AUDIT_LOGS_CACHE,
  AUDIT_LOGS_DEFAULTS,
  AUDIT_LOGS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';
import {
  escapeIlikePattern,
  validateAuditDateBounds,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-domain/admin-security-audit-logs-explorer.domain';
import {
  AuditLogsInvalidRangeException,
  AuditLogsNotFoundException,
  AuditLogsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-exceptions/admin-security-audit-logs-explorer.exceptions';
import { formatAuditLogsAsRag } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-mappers/admin-security-audit-logs-explorer-rag.mapper';
import {
  buildAuditPaginationMeta,
  mapAuditLogDetail,
  mapAuditLogRow,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-mappers/admin-security-audit-logs-explorer.mapper';
import { AdminSecurityAuditLogsExplorerReadRepository } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-repositories/admin-security-audit-logs-explorer-read.repository';

import type { AuditLogsQueryDto } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-dto/admin-security-audit-logs-explorer.dto';
import type {
  AuditLogActorsResult,
  AuditLogDetailResult,
  AuditLogKpisResult,
  AuditLogsListResult,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';

/** Read-only service returning gym-isolated, secret-redacted audit logs, KPIs, actors, and detail. */
@Injectable()
export class AdminSecurityAuditLogsExplorerQueryService {
  private readonly logger = new Logger(AdminSecurityAuditLogsExplorerQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSecurityAuditLogsExplorerReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchAuditLogs(query: AuditLogsQueryDto): Promise<AuditLogsListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? AUDIT_LOGS_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? AUDIT_LOGS_DEFAULTS.DEFAULT_LIMIT;

    try {
      const bounds = validateAuditDateBounds(query.from, query.to);
      const actorHash = query.actor?.trim()
        ? createHash('sha256').update(query.actor.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const actionHash = query.action?.trim()
        ? createHash('sha256').update(query.action.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const entityTypeHash = query.entityType?.trim()
        ? createHash('sha256').update(query.entityType.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const entityIdHash = query.entityId?.trim()
        ? createHash('sha256').update(query.entityId.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const cacheKey = this.redisCache.buildKey(
        AUDIT_LOGS_CACHE.NAMESPACE,
        gymId,
        `list:p${page}:l${limit}:a=${actorHash}:act=${actionHash}:et=${entityTypeHash}:eid=${entityIdHash}:f=${bounds.from ?? ''}:t=${bounds.to ?? ''}`,
      );
      const cached = await this.redisCache.get<AuditLogsListResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, total } = await this.readRepo.fetchPage({
          gymId,
          actorPattern: escapeIlikePattern(query.actor),
          actionPattern: escapeIlikePattern(query.action),
          entityType: query.entityType,
          entityId: query.entityId,
          from: bounds.from,
          to: bounds.to,
          page,
          limit,
        });
        payload = {
          success: true,
          message: AUDIT_LOGS_MESSAGES.LIST_OK,
          data: rows.map(mapAuditLogRow),
          meta: buildAuditPaginationMeta(page, limit, total),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, AUDIT_LOGS_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatAuditLogsAsRag(payload.data, payload.meta);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof AuditLogsInvalidRangeException) throw error;
      this.logger.error(`Audit logs list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AuditLogsQueryFailedException();
    }
  }

  async fetchAuditLogById(id: string): Promise<AuditLogDetailResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const row = await this.readRepo.findById(gymId, id);
      if (!row) throw new AuditLogsNotFoundException();
      return { success: true, message: AUDIT_LOGS_MESSAGES.DETAIL_OK, data: mapAuditLogDetail(row), requestId };
    } catch (error) {
      if (error instanceof AuditLogsNotFoundException) throw error;
      this.logger.error(`Audit log detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AuditLogsQueryFailedException();
    }
  }

  async fetchAuditKpis(): Promise<AuditLogKpisResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const cacheKey = this.redisCache.buildKey(AUDIT_LOGS_CACHE.NAMESPACE, gymId, 'kpis');
      const cached = await this.redisCache.get<AuditLogKpisResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const data = await this.readRepo.fetchKpis(gymId);
        payload = { success: true, message: AUDIT_LOGS_MESSAGES.KPIS_OK, data, requestId };
        await this.redisCache.set(cacheKey, payload, AUDIT_LOGS_CACHE.TTL_SECONDS);
      }
      return { ...payload, requestId };
    } catch (error) {
      this.logger.error(`Audit log KPIs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AuditLogsQueryFailedException();
    }
  }

  async fetchActors(): Promise<AuditLogActorsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const actors = await this.readRepo.listActors(gymId);
      return { success: true, message: AUDIT_LOGS_MESSAGES.ACTORS_OK, data: { actors }, requestId };
    } catch (error) {
      this.logger.error(`Audit log actors failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AuditLogsQueryFailedException();
    }
  }
}
