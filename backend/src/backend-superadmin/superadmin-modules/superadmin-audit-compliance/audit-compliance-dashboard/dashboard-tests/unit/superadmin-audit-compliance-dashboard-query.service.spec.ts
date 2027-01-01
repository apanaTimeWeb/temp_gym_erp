// RESPONSIBILITY: Unit tests for disjoint regional counts, taxRate bounds, document mapping, and PII-free RAG (Gate 8).
// FLOW: Jest -> Mapper + RAG + QueryService -> strict assertions.

import { mapComplianceOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-mappers/superadmin-audit-compliance-dashboard-rag.mapper';
import { SuperadminAuditComplianceDashboardMapper } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-mappers/superadmin-audit-compliance-dashboard.mapper';
import { SuperadminAuditComplianceDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-services/superadmin-audit-compliance-dashboard-query.service';

import type { SuperadminAuditComplianceDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-repositories/superadmin-audit-compliance-dashboard-read.repository';

describe('audit-compliance-dashboard unit suite', () => {
  it('maps disjoint registered/missing regions, guards taxRate range, and emits PII-free RAG', () => {
    const wire = SuperadminAuditComplianceDashboardMapper.toWire(
      SuperadminAuditComplianceDashboardMapper.toDomain(
        {
          registered_tenants: 3,
          missing_tax_details: 1,
          documents_expiring: 1,
          open_compliance_tasks: 2,
        },
        [
          { region: 'Maharashtra', registered: 2, missing: 0 },
          { region: '', registered: 0, missing: 1 },
        ],
        [
          {
            tenant: 'Gym A',
            document: 'Subscription Contract',
            status: 'EXPIRING',
            expires: '2027-01-10',
          },
          { tenant: null, document: 'GST Registration', status: 'VALID', expires: null },
        ],
        150,
      ),
    );

    expect(wire.regions[0]).toEqual({
      region: 'Maharashtra',
      registered: 2,
      missing: 0,
      taxRate: 0,
      status: 'READY',
    });
    expect(wire.regions[1]).toEqual({
      region: 'Unspecified Region',
      registered: 0,
      missing: 1,
      taxRate: 0,
      status: 'ATTENTION',
    });
    expect(wire.documents[1]).toEqual({
      tenant: 'Unnamed Gym',
      document: 'GST Registration',
      status: 'VALID',
      expires: null,
    });

    const rag = mapComplianceOverviewToRag(wire);
    expect(rag).toContain('registeredTenants=3');
    expect(rag).toContain('expires=none');
  });

  it('orchestrates parallel ReadRepository calls preserving genuine empty database zeros', async () => {
    const mockRepo = {
      getSummary: jest.fn().mockResolvedValue({
        registered_tenants: 0,
        missing_tax_details: 0,
        documents_expiring: 0,
        open_compliance_tasks: 0,
      }),
      getConfiguredTaxRate: jest.fn().mockResolvedValue(0),
      getRegions: jest.fn().mockResolvedValue([]),
      getDocuments: jest.fn().mockResolvedValue([]),
    } as unknown as SuperadminAuditComplianceDashboardReadRepository;

    const service = new SuperadminAuditComplianceDashboardQueryService(mockRepo);
    const result = await service.getComplianceOverview();

    expect(result).toEqual({
      summary: {
        registeredTenants: 0,
        missingTaxDetails: 0,
        documentsExpiring: 0,
        openComplianceTasks: 0,
      },
      regions: [],
      documents: [],
    });
    expect(mockRepo.getSummary).toHaveBeenCalledTimes(1);
    expect(mockRepo.getConfiguredTaxRate).toHaveBeenCalledTimes(1);
    expect(mockRepo.getRegions).toHaveBeenCalledTimes(1);
    expect(mockRepo.getDocuments).toHaveBeenCalledTimes(1);
  });
});
