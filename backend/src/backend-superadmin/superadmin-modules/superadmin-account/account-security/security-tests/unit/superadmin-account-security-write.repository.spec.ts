// RESPONSIBILITY: Regression unit tests for SuperadminAccountSecurityWriteRepository & PII-masked RAG mapper (Rules 30, 35, 41, 70, 101, 117).
// FLOW: Mocked EntityManager -> verifies 0-row [[], 0] throws 404, redacted old/new audit on 2FA toggle, and RAG masking.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';

import { SuperadminAccountSecurityNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';
import { mapSuperadminAccountSecurityToRag } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-mappers/superadmin-account-security-rag.mapper';
import { SuperadminAccountSecurityWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-write.repository';

import type { EntityManager } from 'typeorm';

const USER_ID = '550e8400-e29b-41d4-a716-446655440950';

describe('SuperadminAccountSecurityWriteRepository', () => {
  it('throws 404 when updateTwoFactorFlag gets TypeORM 0-row tuple [[], 0] without writing outbox/audit', async () => {
    const query = jest.fn().mockResolvedValueOnce([[], 0]);
    const insert = jest.fn();
    const manager = {
      query,
      getRepository: jest.fn(() => ({ insert })),
    } as unknown as EntityManager;

    const repo = new SuperadminAccountSecurityWriteRepository();
    await expect(
      repo.updateTwoFactorFlag(manager, {
        userId: USER_ID,
        enabled: true,
        previousEnabled: false,
        correlationId: '550e8400-e29b-41d4-a716-446655440999',
        ipAddress: '127.0.0.1',
      }),
    ).rejects.toThrow(SuperadminAccountSecurityNotFoundException);

    expect(insert).not.toHaveBeenCalled();
  });

  it('writes redacted oldValue and newValue on 2FA toggle', async () => {
    const query = jest.fn().mockResolvedValueOnce([[{ id: USER_ID }], 1]);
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

    const repo = new SuperadminAccountSecurityWriteRepository();
    await repo.updateTwoFactorFlag(manager, {
      userId: USER_ID,
      enabled: false,
      previousEnabled: true,
      correlationId: '550e8400-e29b-41d4-a716-446655440999',
      ipAddress: '127.0.0.1',
    });

    expect(outboxInsert).toHaveBeenCalledTimes(1);
    expect(auditInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        oldValue: { twoFactorEnabled: true },
        newValue: { twoFactorEnabled: false },
      }),
    );
  });

  it('masks raw email and phone in RAG markdown output', () => {
    const md = mapSuperadminAccountSecurityToRag({
      id: USER_ID,
      name: 'Aarav Rao',
      email: 'superadmin@demo.gym',
      phone: '+919876543210',
      role: 'SUPERADMIN',
      lastLoginAt: '2026-12-23T09:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      twoFactorEnabled: true,
    });
    expect(md).toContain('s***@demo.gym');
    expect(md).toContain('***10');
    expect(md).not.toContain('superadmin@demo.gym');
    expect(md).not.toContain('9876543210');
  });
});
