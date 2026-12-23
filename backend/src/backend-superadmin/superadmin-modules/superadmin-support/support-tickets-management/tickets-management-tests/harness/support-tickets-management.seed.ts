// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG 19 seed for support-tickets-management (Rule 0G-B).
// FLOW: Unit specs -> buildSupportTicketSeed(); PG harness -> seedSupportTicketsPg(dataSource).

import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import { SupportTicketDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the support-tickets disposable harness seed. */
export const SUPPORT_SEED_IDS = Object.freeze({
  GYM_ID: '99000000-0000-4000-8000-000000002691',
  USER_ASSIGNEE_ID: '99000000-0000-4000-8000-000000002681',
  TICKET_CRITICAL_ID: '99000000-0000-4000-8000-000000002601',
  TICKET_NORMAL_ID: '99000000-0000-4000-8000-000000002602',
} as const);

/** Deterministic domain fixture for offline unit tests. */
export function buildSupportTicketSeed(
  overrides?: Partial<{
    id: string;
    gymId: string;
    gymName: string | null;
    reporterEmail: string | null;
    subject: string;
    status: PlatformSupportStatus;
    priority: PlatformSupportPriority;
    assigneeEmail: string | null;
  }>,
): SupportTicketDomainModel {
  const now = new Date('2026-12-23T10:00:00.000Z');
  return new SupportTicketDomainModel(
    overrides?.id ?? SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
    overrides?.gymId ?? SUPPORT_SEED_IDS.GYM_ID,
    overrides?.gymName === undefined ? 'Iron Peak_100%' : overrides.gymName,
    overrides?.reporterEmail === undefined ? 'owner@ironpeak.test' : overrides.reporterEmail,
    overrides?.subject ?? 'QR check-in broken',
    'Gate scanner returns 403.',
    overrides?.status ?? PlatformSupportStatus.OPEN,
    overrides?.priority ?? PlatformSupportPriority.CRITICAL,
    overrides?.assigneeEmail === undefined ? null : overrides.assigneeEmail,
    [],
    new Date('2026-12-24T10:00:00.000Z'),
    null,
    null,
    now,
    now,
  );
}

/** Seeds idempotent gym, active support agent user, and CRITICAL + NORMAL tickets in PG 19. */
export async function seedSupportTicketsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
       ) VALUES (
         $1::uuid, 'GYMSP26', 'iron-peak-26', 'Iron Peak_100%', 'tenant_sp_26', 'Owner 26', 'owner26@ironpeak.test', '9800002601',
         'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'PRO'
       ) ON CONFLICT ("id") DO NOTHING`,
      [SUPPORT_SEED_IDS.GYM_ID],
    );
    await manager.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active")
       VALUES ($1::uuid, 'agent26@gymsmart.test', 'scrypt_dummy_hash_never_used', 'Support Agent 26', true)
       ON CONFLICT ("id") DO NOTHING`,
      [SUPPORT_SEED_IDS.USER_ASSIGNEE_ID],
    );
    await manager.query(
      `INSERT INTO "platform_support_tickets"
         ("id", "gym_id", "subject", "description", "priority", "status", "reporter_email", "sla_deadline_at", "created_at")
       VALUES
         ($1::uuid, $3::uuid, 'QR check-in broken', 'Scanner returns 403.', 'CRITICAL'::"plat_tkt_priority_enum", 'OPEN'::"plat_tkt_status_enum", 'owner26@ironpeak.test', '2026-12-25T10:00:00Z'::timestamptz, '2026-12-23T08:00:00Z'::timestamptz),
         ($2::uuid, $3::uuid, 'Billing email inquiry', 'Need tax invoice copy.', 'NORMAL'::"plat_tkt_priority_enum", 'WAITING'::"plat_tkt_status_enum", 'owner26@ironpeak.test', NULL, '2026-12-23T09:00:00Z'::timestamptz)
       ON CONFLICT ("id") DO NOTHING`,
      [
        SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
        SUPPORT_SEED_IDS.TICKET_NORMAL_ID,
        SUPPORT_SEED_IDS.GYM_ID,
      ],
    );
  });
}
