// RESPONSIBILITY: Reads and triages MASTER_DB public_bookings and public_contacts leads for Superadmin (Rules 39A, 41, 103).
// FLOW: SuperadminMessagingQuery/CommandController -> LeadsService -> MASTER_DB (public_bookings, public_contacts).

import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BOOKING_STATUSES = new Set(['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED']);
const CONTACT_STATUSES = new Set(['NEW', 'REVIEWED', 'RESOLVED']);

export interface PublicBookingLeadWire {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly bookingDate: string;
  readonly bookingType: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface PublicContactLeadWire {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly status: string;
  readonly createdAt: string;
}

/** Provides read + triage status updates over MASTER_DB public landing intake tables. */
@Injectable()
export class SuperadminMessagingCenterLeadsService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly idempotency: IdempotencyService,
  ) {}

  async listPublicBookings(status?: string): Promise<PublicBookingLeadWire[]> {
    const ds = await this.masterDb.getDataSource();
    const clean = status?.trim().toUpperCase();
    const param = clean && BOOKING_STATUSES.has(clean) ? clean : null;
    const rows = extractReturningRows<Record<string, unknown>>(
      await ds.query(
        `SELECT "id", "name", "email", "phone", "booking_date", "booking_type"::text AS "booking_type", "status"::text AS "status", "created_at"
         FROM "public_bookings"
         WHERE "deleted_at" IS NULL
           AND ($1::text IS NULL OR "status"::text = $1)
         ORDER BY "created_at" DESC
         LIMIT 200`,
        [param],
      ),
    );
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ''),
      email: String(r.email ?? ''),
      phone: String(r.phone ?? ''),
      bookingDate: r.booking_date instanceof Date ? r.booking_date.toISOString() : String(r.booking_date ?? ''),
      bookingType: String(r.booking_type ?? ''),
      status: String(r.status ?? ''),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
    }));
  }

  async listPublicContacts(status?: string): Promise<PublicContactLeadWire[]> {
    const ds = await this.masterDb.getDataSource();
    const clean = status?.trim().toUpperCase();
    const param = clean && CONTACT_STATUSES.has(clean) ? clean : null;
    const rows = extractReturningRows<Record<string, unknown>>(
      await ds.query(
        `SELECT "id", "name", "email", "message", "status"::text AS "status", "created_at"
         FROM "public_contacts"
         WHERE "deleted_at" IS NULL
           AND ($1::text IS NULL OR "status"::text = $1)
         ORDER BY "created_at" DESC
         LIMIT 200`,
        [param],
      ),
    );
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ''),
      email: String(r.email ?? ''),
      message: String(r.message ?? ''),
      status: String(r.status ?? ''),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
    }));
  }

  async updateBookingStatus(
    actorId: string,
    id: string,
    rawStatus: string,
    idempotencyKey: string | undefined,
    requestId: string,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: { id: string; status: string }; requestId: string }>> {
    if (!UUID_RE.test(id)) {
      throw new BadRequestException({ message: 'Invalid booking ID.', error: 'BAD_REQUEST', errorCode: 'LEADS.BOOKING.INVALID_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const nextStatus = rawStatus.trim().toUpperCase();
    if (!BOOKING_STATUSES.has(nextStatus)) {
      throw new BadRequestException({ message: 'Invalid booking status.', error: 'BAD_REQUEST', errorCode: 'LEADS.BOOKING.INVALID_STATUS', statusCode: HttpStatus.BAD_REQUEST });
    }
    const ds = await this.masterDb.getDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId, tenantScope: 'PLATFORM_SCOPED', endpoint: `PATCH /api/v1/superadmin/messaging/public-bookings/${id}`, idempotencyKey, payload: { id, status: nextStatus } },
      async () => {
        const updated = extractReturningRows<{ id: string }>(
          await ds.query(
            `UPDATE "public_bookings" SET "status" = $2::"public_bookings_status_enum", "updated_at" = now()
             WHERE "id" = $1::uuid AND "deleted_at" IS NULL RETURNING "id"`,
            [id, nextStatus],
          ),
        );
        if (updated.length === 0) {
          throw new NotFoundException({ message: 'Public booking not found.', error: 'NOT_FOUND', errorCode: 'LEADS.BOOKING.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
        }
        return { statusCode: HttpStatus.OK, body: { success: true, message: `Booking marked ${nextStatus}.`, data: { id, status: nextStatus }, requestId } };
      },
    );
  }

  async updateContactStatus(
    actorId: string,
    id: string,
    rawStatus: string,
    idempotencyKey: string | undefined,
    requestId: string,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: { id: string; status: string }; requestId: string }>> {
    if (!UUID_RE.test(id)) {
      throw new BadRequestException({ message: 'Invalid contact ID.', error: 'BAD_REQUEST', errorCode: 'LEADS.CONTACT.INVALID_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const nextStatus = rawStatus.trim().toUpperCase();
    if (!CONTACT_STATUSES.has(nextStatus)) {
      throw new BadRequestException({ message: 'Invalid contact status.', error: 'BAD_REQUEST', errorCode: 'LEADS.CONTACT.INVALID_STATUS', statusCode: HttpStatus.BAD_REQUEST });
    }
    const ds = await this.masterDb.getDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId, tenantScope: 'PLATFORM_SCOPED', endpoint: `PATCH /api/v1/superadmin/messaging/public-contacts/${id}`, idempotencyKey, payload: { id, status: nextStatus } },
      async () => {
        const updated = extractReturningRows<{ id: string }>(
          await ds.query(
            `UPDATE "public_contacts" SET "status" = $2::"public_contacts_status_enum", "updated_at" = now()
             WHERE "id" = $1::uuid AND "deleted_at" IS NULL RETURNING "id"`,
            [id, nextStatus],
          ),
        );
        if (updated.length === 0) {
          throw new NotFoundException({ message: 'Contact inquiry not found.', error: 'NOT_FOUND', errorCode: 'LEADS.CONTACT.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
        }
        return { statusCode: HttpStatus.OK, body: { success: true, message: `Contact inquiry marked ${nextStatus}.`, data: { id, status: nextStatus }, requestId } };
      },
    );
  }
}
