// RESPONSIBILITY: Regression unit tests for SuperadminAccountProfileOverviewWriteRepository (Rules 30, 35, 41, 70, 101).
// FLOW: Mocked EntityManager -> verifies extractReturningRows 0-row [[], 0] throws 404 and valid update audits redacted old/new values.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';

import { SuperadminAccountProfileNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';
import { SuperadminAccountProfileOverviewWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-write.repository';

import type { EntityManager } from 'typeorm';

const USER_ID = '550e8400-e29b-41d4-a716-446655440910';

describe('SuperadminAccountProfileOverviewWriteRepository', () => {
  it('throws 404 when TypeORM RETURNING returns 0-row tuple [[], 0] and skips outbox/audit writes', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ phone: '+919876540000', timezone: 'Asia/Kolkata', language: 'en' }])
      .mockResolvedValueOnce([[], 0]);
    const insert = jest.fn();
    const manager = {
      query,
      getRepository: jest.fn(() => ({ insert })),
    } as unknown as EntityManager;

    const repo = new SuperadminAccountProfileOverviewWriteRepository();

    await expect(
      repo.updateProfile(manager, {
        userId: USER_ID,
        name: 'Aarav Rao',
        phone: '+919876543210',
        timezone: 'UTC',
        language: 'hi',
        correlationId: '550e8400-e29b-41d4-a716-446655440999',
        ipAddress: '127.0.0.1',
      }),
    ).rejects.toThrow(SuperadminAccountProfileNotFoundException);

    expect(insert).not.toHaveBeenCalled();
  });

  it('records redacted oldValue and newValue in audit_logs when update succeeds', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ phone: '+919876540011', timezone: 'Asia/Kolkata', language: 'en' }])
      .mockResolvedValueOnce([[{ id: USER_ID }], 1])
      .mockResolvedValueOnce([]);
    const outboxInsert = jest.fn().mockResolvedValue(undefined);
    const auditInsert = jest.fn().mockResolvedValue(undefined);
    const manager = {
      query,
      getRepository: jest.fn((entity: unknown) => {
        if (entity === EventsOutboxEntity) return { insert: outboxInsert };
        if (entity === AuditLogEntity) return { insert: auditInsert };
        return { insert: jest.fn() };
      }),
    } as unknown as EntityManager;

    const repo = new SuperadminAccountProfileOverviewWriteRepository();
    await repo.updateProfile(manager, {
      userId: USER_ID,
      name: 'Aarav Rao',
      phone: '+919876543210',
      timezone: 'UTC',
      language: 'hi',
      correlationId: '550e8400-e29b-41d4-a716-446655440999',
      ipAddress: '127.0.0.1',
    });

    expect(outboxInsert).toHaveBeenCalledTimes(1);
    expect(auditInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        oldValue: { phoneMasked: '***11', timezone: 'Asia/Kolkata', language: 'en' },
        newValue: { phoneMasked: '***10', timezone: 'UTC', language: 'hi' },
      }),
    );
    const serializedAudit = JSON.stringify(auditInsert.mock.calls[0]);
    expect(serializedAudit).not.toContain('9876540011');
    expect(serializedAudit).not.toContain('9876543210');
  });

  it('throws 404 on enqueueDataExportRequest when user is deactivated or lacks active SUPERADMIN membership', async () => {
    const query = jest.fn().mockResolvedValueOnce([]);
    const insert = jest.fn();
    const manager = {
      query,
      getRepository: jest.fn(() => ({ insert })),
    } as unknown as EntityManager;

    const repo = new SuperadminAccountProfileOverviewWriteRepository();
    await expect(
      repo.enqueueDataExportRequest(manager, {
        userId: USER_ID,
        correlationId: '550e8400-e29b-41d4-a716-446655440999',
        ipAddress: '127.0.0.1',
      }),
    ).rejects.toThrow(SuperadminAccountProfileNotFoundException);

    expect(insert).not.toHaveBeenCalled();
  });
});
