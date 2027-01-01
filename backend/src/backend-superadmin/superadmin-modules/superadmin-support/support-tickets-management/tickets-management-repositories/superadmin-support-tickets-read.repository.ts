// RESPONSIBILITY: Parameterized MASTER_DB read queries for platform_support_tickets & messages (Rules 0A.2, 17, 75, 94).
// FLOW: QueryService/Orchestrator -> SuperadminSupportTicketsReadRepository -> domain/wire models.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  escapeTicketLikePattern,
  isUuidString,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';
import { SuperadminSupportTicketsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-mappers/superadmin-support-tickets.mapper';

import type {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import type { SupportTicketDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';
import type {
  RawSupportTicketMessageRow,
  RawSupportTicketRow,
  SupportTicketMessageWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';
import type { EntityManager } from 'typeorm';

/** Read repository joining platform_gyms.gym_name and assignee email read-only. */
@Injectable()
export class SuperadminSupportTicketsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Returns paginated active support tickets matching wildcard-safe search and enum filters. */
  async listTickets(input: {
    page: number;
    limit: number;
    search?: string;
    status?: PlatformSupportStatus;
    priority?: PlatformSupportPriority;
  }): Promise<{ items: SupportTicketDomainModel[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['t."deleted_at" IS NULL', 'g."deleted_at" IS NULL'];
    const params: unknown[] = [];

    const trimmedSearch = input.search?.trim();
    if (trimmedSearch) {
      params.push(`%${escapeTicketLikePattern(trimmedSearch.toLowerCase())}%`);
      const i = params.length;
      conditions.push(
        `(LOWER(g."gym_name") LIKE $${i}::text ESCAPE '\\' OR LOWER(t."subject") LIKE $${i}::text ESCAPE '\\' OR LOWER(t."id"::text) LIKE $${i}::text ESCAPE '\\')`,
      );
    }
    if (input.status) {
      params.push(input.status);
      conditions.push(`t."status" = $${params.length}::plat_tkt_status_enum`);
    }
    if (input.priority) {
      params.push(input.priority);
      conditions.push(`t."priority" = $${params.length}::plat_tkt_priority_enum`);
    }

    const whereSql = conditions.join(' AND ');
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "platform_support_tickets" t
       INNER JOIN "platform_gyms" g ON g."id" = t."gym_id"
       WHERE ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);

    const offset = (input.page - 1) * input.limit;
    const rowsParams = [...params, input.limit, offset];
    const limitIdx = rowsParams.length - 1;
    const offsetIdx = rowsParams.length;
    const raw: unknown = await ds.query(
      `SELECT
         t."id", t."gym_id", g."gym_name", t."reporter_email", t."subject", t."description",
         t."status", t."priority", u."email" AS "assignee_email", t."attachments_json",
         t."sla_deadline_at", t."first_response_at", t."resolution_time_minutes",
         t."resolved_at", t."created_at", t."updated_at"
       FROM "platform_support_tickets" t
       INNER JOIN "platform_gyms" g ON g."id" = t."gym_id"
       LEFT JOIN "users" u ON u."id" = t."assigned_user_id" AND u."deleted_at" IS NULL
       WHERE ${whereSql}
       ORDER BY t."created_at" DESC, t."id" DESC
       LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`,
      rowsParams,
    );
    return {
      total,
      items: extractReturningRows<RawSupportTicketRow>(raw).map((row) =>
        SuperadminSupportTicketsMapper.toDomain(row),
      ),
    };
  }

  /** Fetches one active ticket joined with gym name and assignee email. */
  async findActiveById(
    ticketId: string,
    manager?: EntityManager,
  ): Promise<SupportTicketDomainModel | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT
         t."id", t."gym_id", g."gym_name", t."reporter_email", t."subject", t."description",
         t."status", t."priority", u."email" AS "assignee_email", t."attachments_json",
         t."sla_deadline_at", t."first_response_at", t."resolution_time_minutes",
         t."resolved_at", t."created_at", t."updated_at"
       FROM "platform_support_tickets" t
       INNER JOIN "platform_gyms" g ON g."id" = t."gym_id"
       LEFT JOIN "users" u ON u."id" = t."assigned_user_id" AND u."deleted_at" IS NULL
       WHERE t."id" = $1::uuid AND t."deleted_at" IS NULL AND g."deleted_at" IS NULL
       LIMIT 1`,
      [ticketId],
    );
    const first = extractReturningRows<RawSupportTicketRow>(raw)[0];
    return first ? SuperadminSupportTicketsMapper.toDomain(first) : null;
  }

  /** Lists chronological child messages belonging to one ticket. */
  async listMessages(
    ticketId: string,
    manager?: EntityManager,
  ): Promise<SupportTicketMessageWire[]> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT
         "id", "ticket_id", "sender_id", "sender_name", "sender_role",
         "content", "is_internal_note", "attachments_json", "created_at"
       FROM "platform_support_ticket_messages"
       WHERE "ticket_id" = $1::uuid
       ORDER BY "created_at" ASC, "id" ASC`,
      [ticketId],
    );
    return extractReturningRows<RawSupportTicketMessageRow>(raw).map((row) =>
      SuperadminSupportTicketsMapper.toMessageWire(row),
    );
  }

  /** Resolves an active platform user UUID by UUID or case-insensitive email (read-only). */
  async findActiveUserByAssignee(
    assignee: string,
    manager?: EntityManager,
  ): Promise<{ id: string; fullName: string } | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const trimmed = assignee.trim();
    const raw: unknown = isUuidString(trimmed)
      ? await runner.query(
          `SELECT "id", "full_name" FROM "users" WHERE "id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true LIMIT 1`,
          [trimmed],
        )
      : await runner.query(
          `SELECT "id", "full_name" FROM "users" WHERE LOWER("email") = LOWER($1::varchar) AND "deleted_at" IS NULL AND "is_active" = true LIMIT 1`,
          [trimmed],
        );
    const first = extractReturningRows<{ id: string; full_name: string }>(raw)[0];
    return first ? { id: first.id, fullName: first.full_name } : null;
  }
}
