// RESPONSIBILITY: Idempotent auto-invoice renewal engine moving due auto_renew subscriptions to PAST_DUE and generating ISSUED RECURRING platform_saas_invoices.
// FLOW: OnModuleInit (when SAAS_RENEWAL_WORKER_ENABLED=true) or POST /run-renewals -> FOR UPDATE lock -> re-check status & amount -> insert invoice + mark PAST_DUE (no unpaid expiry extension).

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

export interface RenewalRunSummary {
  readonly scanned: number;
  readonly renewed: number;
  readonly skipped: number;
  readonly invoiceIds: readonly string[];
}

interface DueSubscriptionRow {
  id: string;
  gym_id: string;
  plan_id: string;
  amount_minor: number;
  currency: string;
  expires_at: Date | string;
  plan_name: string | null;
  billing_cycle: string | null;
}

const RENEWABLE_SUBSCRIPTION_STATUSES = new Set(['ACTIVE', 'TRIAL']);
// Platform GST rate (18% = 1800 bps) applied only to INR invoices until central tax-policy config exists.
const DEFAULT_INR_GST_RATE_BPS = 1800n;

function computeRenewalAmounts(subtotalMinor: bigint, currency: string): {
  readonly taxMinor: bigint;
  readonly totalMinor: bigint;
} {
  const rateBps = currency.trim().toUpperCase() === 'INR' ? DEFAULT_INR_GST_RATE_BPS : 0n;
  const taxMinor = rateBps > 0n ? (subtotalMinor * rateBps + 5000n) / 10000n : 0n;
  return { taxMinor, totalMinor: subtotalMinor + taxMinor };
}

/**
 * Generates recurring SaaS renewal invoices idempotently for expired auto-renew subscriptions.
 */
@Injectable()
export class SuperadminBillingRenewalService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SuperadminBillingRenewalService.name);
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private readonly appConfig: AppConfigService,
    private readonly masterDb: MasterDataSourceProvider,
  ) {}

  onModuleInit(): void {
    if (!this.appConfig.get('SAAS_RENEWAL_WORKER_ENABLED')) {
      this.logger.log('SuperadminBillingRenewalService cron disabled (set SAAS_RENEWAL_WORKER_ENABLED=true to enable).');
      return;
    }
    const intervalMs = this.appConfig.get('SAAS_RENEWAL_WORKER_INTERVAL_MS');
    this.timer = setInterval(() => {
      void this.runRenewals().catch((err: unknown) => {
        this.logger.error(`SaaS auto-renewal pass failed err=${err instanceof Error ? err.name : 'unknown'}`);
      });
    }, intervalMs);
    this.timer.unref();
    this.logger.log(`SuperadminBillingRenewalService cron started intervalMs=${intervalMs}`);
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Processes all due auto-renew subscriptions atomically inside per-subscription transactions. */
  async runRenewals(actorUserId?: string): Promise<RenewalRunSummary> {
    if (this.isRunning) return { scanned: 0, renewed: 0, skipped: 0, invoiceIds: [] };
    this.isRunning = true;
    try {
      const ds = await this.masterDb.getDataSource();
      const dueRows = (await ds.query(
        `SELECT s."id", s."gym_id", s."plan_id", s."amount_minor", s."currency", s."expires_at",
                p."name" AS "plan_name", p."billing_cycle"
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id" AND p."deleted_at" IS NULL
         WHERE s."deleted_at" IS NULL
           AND s."auto_renew" = true
           AND s."status" IN ('ACTIVE'::"plat_saas_sub_status_enum", 'TRIAL'::"plat_saas_sub_status_enum")
           AND s."expires_at" <= now()
         ORDER BY s."expires_at" ASC
         LIMIT 200`,
      )) as DueSubscriptionRow[];

      let renewed = 0;
      let skipped = 0;
      const invoiceIds: string[] = [];

      for (const candidate of dueRows) {
        const qr = ds.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
          const lockedRows = (await qr.query(
            `SELECT "id", "expires_at", "status"::text AS "status", "auto_renew", "amount_minor", "currency"
             FROM "platform_saas_subscriptions"
             WHERE "id" = $1::uuid AND "deleted_at" IS NULL
             FOR UPDATE`,
            [candidate.id],
          )) as Array<{ id: string; expires_at: Date | string; status: string; auto_renew: boolean; amount_minor: number; currency: string }>;
          const locked = lockedRows[0];
          if (
            !locked ||
            !locked.auto_renew ||
            !RENEWABLE_SUBSCRIPTION_STATUSES.has(locked.status) ||
            new Date(locked.expires_at).getTime() > Date.now()
          ) {
            await qr.rollbackTransaction();
            skipped += 1;
            continue;
          }

          const rawAmount = Number(locked.amount_minor);
          if (!Number.isSafeInteger(rawAmount) || rawAmount <= 0) {
            await qr.rollbackTransaction();
            skipped += 1;
            this.logger.warn(`Auto-renewal skipped invalid amount sub=${candidate.id} amount=${String(locked.amount_minor)}`);
            continue;
          }

          const currentExpiry = new Date(locked.expires_at);
          const isWeekly = (candidate.billing_cycle ?? '').toUpperCase() === 'WEEKLY';
          const periodKey = `${currentExpiry.getUTCFullYear()}${String(currentExpiry.getUTCMonth() + 1).padStart(2, '0')}${isWeekly ? String(currentExpiry.getUTCDate()).padStart(2, '0') : ''}`;
          const refNumber = `REN-${locked.id.slice(0, 8).toUpperCase()}-${periodKey}`;
          const existingInv = (await qr.query(
            `SELECT "id" FROM "platform_saas_invoices" WHERE "subscription_id" = $1::uuid AND "invoice_number" = $2 AND "deleted_at" IS NULL LIMIT 1`,
            [locked.id, refNumber],
          )) as Array<{ id: string }>;
          if (existingInv.length > 0) {
            await qr.rollbackTransaction();
            skipped += 1;
            continue;
          }

          const subtotalMinor = BigInt(rawAmount);
          const { taxMinor, totalMinor } = computeRenewalAmounts(subtotalMinor, locked.currency);
          const dueAt = new Date(Date.now() + 7 * 86_400_000);
          const invoiceId = generateUuidV4();

          await qr.query(
            `INSERT INTO "platform_saas_invoices" (
               "id", "gym_id", "subscription_id", "invoice_number",
               "subtotal_minor", "discount_minor", "tax_minor", "total_minor",
               "currency", "status", "invoice_type", "plan_name",
               "issued_at", "due_at", "notes", "recovery_attempts"
             ) VALUES (
               $1::uuid, $2::uuid, $3::uuid, $4,
               $5::bigint, 0, $6::bigint, $7::bigint,
               $8, 'ISSUED'::"plat_saas_inv_status_enum", 'RECURRING'::"plat_saas_inv_type_enum", $9,
               now(), $10::timestamptz, $11, 0
             )`,
            [
              invoiceId,
              candidate.gym_id,
              locked.id,
              refNumber,
              subtotalMinor.toString(),
              taxMinor.toString(),
              totalMinor.toString(),
              locked.currency,
              candidate.plan_name ?? 'SaaS Subscription',
              dueAt.toISOString(),
              `Auto-renewal for period ${periodKey}${actorUserId ? ` (triggered by ${actorUserId.slice(0, 8)})` : ''}`,
            ],
          );

          // Hold subscription as PAST_DUE until payment settles; do not extend expires_at on an unpaid invoice.
          await qr.query(
            `UPDATE "platform_saas_subscriptions"
             SET "status" = 'PAST_DUE'::"plat_saas_sub_status_enum", "updated_at" = now()
             WHERE "id" = $1::uuid`,
            [locked.id],
          );

          await qr.commitTransaction();
          invoiceIds.push(invoiceId);
          renewed += 1;
        } catch (err) {
          await qr.rollbackTransaction().catch(() => undefined);
          skipped += 1;
          this.logger.warn(`Auto-renewal skipped sub=${candidate.id} err=${err instanceof Error ? err.name : 'unknown'}`);
        } finally {
          await qr.release();
        }
      }

      return { scanned: dueRows.length, renewed, skipped, invoiceIds };
    } finally {
      this.isRunning = false;
    }
  }
}
