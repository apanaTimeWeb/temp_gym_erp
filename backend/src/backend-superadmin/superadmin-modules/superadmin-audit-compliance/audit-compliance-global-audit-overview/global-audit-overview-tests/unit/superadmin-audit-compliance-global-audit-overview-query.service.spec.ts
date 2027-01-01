// RESPONSIBILITY: Unit tests for role mapping, empty PaginationMeta >= 1, secret-free details, LIKE escaping, and IP-free RAG (Gate 8).
// FLOW: Jest -> Domain/Mapper/RAG + ReadRepository + QueryService -> strict assertions.

import { normalizeAuditActorRole } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-domain/superadmin-audit-compliance-global-audit-overview.domain';
import { mapGlobalAuditToRag } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-mappers/superadmin-audit-compliance-global-audit-overview-rag.mapper';
import { SuperadminAuditComplianceGlobalAuditOverviewMapper } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-mappers/superadmin-audit-compliance-global-audit-overview.mapper';
import { SuperadminAuditComplianceGlobalAuditOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-repositories/superadmin-audit-compliance-global-audit-overview-read.repository';
import { SuperadminAuditComplianceGlobalAuditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-services/superadmin-audit-compliance-global-audit-overview-query.service';

import type { RawGlobalAuditRow } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const SAMPLE_RAW: RawGlobalAuditRow = {
  id: '88888888-8888-4888-8888-888888888801',
  created_at: new Date('2026-12-23T11:30:00.000Z'),
  actor_id: 'system-cron',
  actor_name: null,
  actor_role: 'MANAGER',
  gym_id: '550e8400-e29b-41d4-a716-446655440999',
  gym_name: 'Power Gym',
  action: 'AUTH.LOGIN.FAILED',
  entity_type: 'auth_device_sessions',
  entity_id: 'sess-001',
  ip_address: '203.0.113.9',
  correlation_id: '99999999-9999-4999-8999-999999999901',
  derived_actor_type: 'TENANT',
  derived_severity: 'CRITICAL',
};

describe('audit-compliance-global-audit-overview unit suite', () => {
  it('maps DB roles to FE Zod enum, builds secret-free details, and strips IPs from RAG output', () => {
    expect(normalizeAuditActorRole('MANAGER')).toBe('STAFF');
    expect(normalizeAuditActorRole('TRAINER')).toBe('STAFF');
    expect(normalizeAuditActorRole('SYSTEM')).toBeUndefined();
    expect(normalizeAuditActorRole('SUPERADMIN')).toBe('SUPERADMIN');

    const wire = SuperadminAuditComplianceGlobalAuditOverviewMapper.toWire(
      SuperadminAuditComplianceGlobalAuditOverviewMapper.toDomain(SAMPLE_RAW),
    );
    expect(wire.actorRole).toBe('STAFF');
    expect(wire.timestamp).toBe('2026-12-23T11:30:00.000Z');
    expect(wire.details).toBe('AUTH.LOGIN.FAILED on auth_device_sessions (sess-001)');

    const rag = mapGlobalAuditToRag([wire]);
    expect(rag).not.toContain('203.0.113.9');
    expect(rag).toContain('CRITICAL');
    expect(mapGlobalAuditToRag([])).toContain('No audit log events');
  });

  it('builds FE-compatible PaginationMeta with totalPages >= 1 and clamps out-of-range pages', () => {
    expect(SuperadminAuditComplianceGlobalAuditOverviewMapper.buildListMeta(0, 1, 20)).toEqual({
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(SuperadminAuditComplianceGlobalAuditOverviewMapper.buildListMeta(41, 99, 20)).toEqual({
      total: 41,
      page: 3,
      limit: 20,
      totalPages: 3,
      hasNextPage: false,
      hasPrevPage: true,
    });
  });

  it('escapes LIKE wildcards and returns empty meta cleanly when count is 0', async () => {
    const queryMock = jest.fn().mockResolvedValueOnce([{ total: 0 }]);
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({ query: queryMock }),
    } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminAuditComplianceGlobalAuditOverviewReadRepository(masterDb);
    const service = new SuperadminAuditComplianceGlobalAuditOverviewQueryService(repo);

    const res = await service.listGlobalAuditLogs({
      page: 1,
      limit: 20,
      search: '50%_x\\',
      severity: 'CRITICAL',
      actorType: 'TENANT',
    });

    expect(res.data).toEqual([]);
    expect(res.meta.totalPages).toBe(1);
    expect(queryMock).toHaveBeenCalledTimes(1);
    const params = queryMock.mock.calls[0]?.[1] as unknown[];
    expect(params[0]).toBe('%50\\%\\_x\\\\%');
    expect(params[1]).toBe('CRITICAL');
    expect(params[2]).toBe('TENANT');
  });
});
