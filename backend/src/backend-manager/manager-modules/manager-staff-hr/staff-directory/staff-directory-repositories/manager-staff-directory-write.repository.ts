// RESPONSIBILITY: Transactional SQL writes for TENANT_DB.staff, branch_staff, events_outbox, and audit_logs (Rules 7, 8A.1, 30, 53).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> TENANT_DB (zero sibling entity imports).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { StaffAuditEventInput } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface StaffInsertValues {
  gymId: string; branchId: string; userId?: string | null; employeeCode: string; fullName: string; email: string; phone: string;
  roleCode: string; gender: string; address: string | null; department: string | null;
  salaryMinor: number; currency: string; salaryType: string; paymentCycle: string | null;
  status: string; joinedDate: string | null; aadhaarEnc: string | null; panEnc: string | null;
  bankAccountEnc: string | null; upiIdEnc: string | null; bankName: string | null; ifscCode: string | null;
  emergencyName: string | null; emergencyPhone: string | null; certifications: string[];
}

/** Concern-split write repository enforcing branch scope and encrypted KYC persistence. */
@Injectable()
export class ManagerStaffDirectoryWriteRepository {
  /** Locks an active branch staff row FOR UPDATE. */
  async lockActiveById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<{ id: string; user_id: string | null; status: string; full_name: string } | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "user_id", "status", "full_name" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, branchId, id],
    );
    return extractReturningRows<{ id: string; user_id: string | null; status: string; full_name: string }>(raw)[0] ?? null;
  }

  /** Inserts TENANT_DB.staff row + primary branch_staff junction row atomically. */
  async insertStaffWithBranchLink(manager: EntityManager, v: StaffInsertValues): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "staff" (
         "gym_id", "primary_branch_id", "user_id", "employee_code", "full_name", "email", "phone", "role_code",
         "gender", "address", "department", "salary_minor", "currency", "salary_type", "payment_cycle",
         "status", "joined_date", "aadhaar_encrypted", "pan_encrypted", "bank_account_encrypted", "upi_id_encrypted",
         "bank_name", "ifsc_code", "emergency_contact_name", "emergency_contact_phone", "certifications"
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11, $12::int, $13, $14, $15,
         $16::staff_status_enum, $17::date, $18, $19, $20, $21, $22, $23, $24, $25, $26::jsonb
       ) RETURNING "id"`,
      [
        v.gymId, v.branchId, v.userId ?? null, v.employeeCode, v.fullName, v.email, v.phone, v.roleCode,
        v.gender, v.address, v.department, v.salaryMinor, v.currency, v.salaryType, v.paymentCycle,
        v.status, v.joinedDate, v.aadhaarEnc, v.panEnc, v.bankAccountEnc, v.upiIdEnc,
        v.bankName, v.ifscCode, v.emergencyName, v.emergencyPhone, JSON.stringify(v.certifications),
      ],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new Error('staff INSERT returned no id');
    await manager.query(
      `INSERT INTO "branch_staff" ("gym_id", "branch_id", "staff_id", "is_primary") VALUES ($1::uuid, $2::uuid, $3::uuid, true)`,
      [v.gymId, v.branchId, id],
    );
    return id;
  }

  /** Partially updates only explicitly provided staff columns (preserves existing encrypted KYC when omitted). */
  async updateStaffFields(manager: EntityManager, gymId: string, branchId: string, id: string, updates: Record<string, unknown>): Promise<boolean> {
    const allowed: Record<string, string> = {
      full_name: '"full_name"', email: '"email"', phone: '"phone"', role_code: '"role_code"',
      gender: '"gender"', address: '"address"', department: '"department"', salary_minor: '"salary_minor"::int',
      salary_type: '"salary_type"', payment_cycle: '"payment_cycle"', status: '"status"::staff_status_enum',
      joined_date: '"joined_date"::date', aadhaar_encrypted: '"aadhaar_encrypted"', pan_encrypted: '"pan_encrypted"',
      bank_account_encrypted: '"bank_account_encrypted"', upi_id_encrypted: '"upi_id_encrypted"',
      bank_name: '"bank_name"', ifsc_code: '"ifsc_code"', emergency_contact_name: '"emergency_contact_name"',
      emergency_contact_phone: '"emergency_contact_phone"', certifications: '"certifications"::jsonb',
      user_id: '"user_id"::uuid',
    };
    const sets: string[] = [];
    const params: unknown[] = [gymId, branchId, id];
    for (const [col, val] of Object.entries(updates)) {
      const expr = allowed[col];
      if (!expr) continue;
      params.push(val);
      const cast = expr.includes('::') ? `::${expr.split('::')[1]}` : '';
      const colName = expr.split('::')[0];
      sets.push(`${colName} = $${params.length}${cast}`);
    }
    if (sets.length === 0) return true;
    const raw: unknown = await manager.query(
      `UPDATE "staff" SET ${sets.join(', ')}, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      params,
    );
    return extractReturningRows<{ id: string }>(raw).length === 1;
  }

  /** Soft-deletes a branch staff row cleanly (Rule 29). */
  async softDeleteById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<boolean> {
    const raw: unknown = await manager.query(
      `UPDATE "staff" SET "deleted_at" = now(), "status" = 'INACTIVE'::staff_status_enum, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length === 1;
  }

  /** Writes durable outbox event (zero KYC PII) and redacted audit_logs entry inside active TX. */
  async recordEventAndAudit(manager: EntityManager, input: StaffAuditEventInput): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: 'staff',
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
