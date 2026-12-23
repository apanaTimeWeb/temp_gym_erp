// RESPONSIBILITY: Transactional write repository queueing direct tenant messages truthfully as QUEUED + outbox (Rules 30, 50, 80, 113).
// FLOW: OrchestratorService -> UnitOfWork -> SuperadminMessagingWriteRepository -> platform_messages + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_MESSAGES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';
import { resolveServerRecipient } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-domain/superadmin-messaging-center.domain';
import {
  SuperadminMessageConflictException,
  SuperadminMessageTenantNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';
import {
  fetchMessageWithTenant,
  recordMessageEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-audit.utils';

import type { SuperadminMessageCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-create.dto';
import type {
  MessageAuditMeta,
  RawMessagingGymTargetRow,
  RawPlatformMessageRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { EntityManager } from 'typeorm';

/** Write-side CQRS repository executing strictly inside an active TypeORM transaction. */
@Injectable()
export class SuperadminMessagingWriteRepository {
  /**
   * Resolves target active gym, derives recipient server-side, queues message as QUEUED, and emits outbox + audit.
   * @param manager - Active transactional EntityManager.
   * @param dto - Validated message creation payload.
   * @param meta - Request-scoped audit attribution bundle.
   * @returns Newly queued message joined with authoritative tenant name (no raw recipient PII).
   * @throws SuperadminMessageTenantNotFoundException if target gym is missing or inactive.
   * @throws SuperadminMessageInvalidPayloadException if required channel contact is missing.
   */
  async queueMessage(
    manager: EntityManager,
    dto: SuperadminMessageCreateDto,
    meta: MessageAuditMeta,
  ): Promise<RawPlatformMessageRow> {
    const gymRaw: unknown = await manager.query(
      `SELECT "id", "gym_name", "owner_email", "phone"
       FROM "platform_gyms"
       WHERE "id" = $1 AND "deleted_at" IS NULL AND "access_status" = 'ACTIVE'
       LIMIT 1`,
      [dto.tenantId],
    );
    const gym = extractReturningRows<RawMessagingGymTargetRow>(gymRaw)[0];
    if (!gym) throw new SuperadminMessageTenantNotFoundException();

    const recipient = resolveServerRecipient(gym, dto.channel);
    const now = new Date();
    const insertedRaw: unknown = await manager.query(
      `INSERT INTO "platform_messages" (
         "gym_id", "channel", "recipient", "subject", "body",
         "status", "scheduled_at", "sent_at", "created_at", "updated_at"
       ) VALUES ($1, $2::"plat_msg_channel_enum", $3, $4, $5, 'QUEUED'::"plat_msg_status_enum", NULL, NULL, $6, $6)
       RETURNING "id"`,
      [gym.id, dto.channel, recipient, dto.subject, dto.body, now],
    );
    const createdId = extractReturningRows<{ id: string }>(insertedRaw)[0]?.id;
    if (!createdId) {
      throw new SuperadminMessageConflictException('Failed to queue platform message.');
    }

    await recordMessageEventAndAudit(manager, {
      eventName: SUPERADMIN_MESSAGES_EVENTS.QUEUED,
      messageId: createdId,
      gymId: gym.id,
      meta,
      occurredAt: now,
      payload: { channel: dto.channel, status: 'QUEUED', subjectLength: dto.subject.length },
    });

    const fullRow = await fetchMessageWithTenant(manager, createdId);
    if (!fullRow) throw new SuperadminMessageTenantNotFoundException();
    return fullRow;
  }
}
