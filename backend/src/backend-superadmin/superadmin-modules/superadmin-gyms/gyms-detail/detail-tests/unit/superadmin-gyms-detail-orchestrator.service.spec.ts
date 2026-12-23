// RESPONSIBILITY: Unit tests for gyms-detail business-overview mapping, 404 handling, and RAG redaction (Rule 101).
// FLOW: Isolated harness -> SuperadminGymsDetailOrchestratorService.

import { SuperadminGymDetailNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';
import { mapSuperadminGymDetailToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail-rag.mapper';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';
import { createGymsDetailTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-tests/harness/gyms-detail.harness';
import { buildGymDetailRowSeed } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-tests/harness/gyms-detail.seed';

describe('SuperadminGymsDetailOrchestratorService', () => {
  it('maps platform_gyms + lifecycle events into SuperadminGymDetailPayload with honest zeroed pending blocks', async () => {
    const seed = buildGymDetailRowSeed();
    const moduleRef = await createGymsDetailTestHarness({
      readRepo: { fetchGymOverviewRows: jest.fn().mockResolvedValue(seed) },
    });
    const service = moduleRef.get(SuperadminGymsDetailOrchestratorService);

    const overview = await service.getBusinessOverview(seed.gym.id);
    expect(overview.gymId).toBe(seed.gym.id);
    expect(overview.status).toBe('ACTIVE');
    expect(overview.tabs).toHaveLength(7);
    expect(overview.activity).toHaveLength(1);
    expect(overview.usage).toEqual([]);
    expect(overview.support.openTickets).toBe(0);

    const md = mapSuperadminGymDetailToRag(overview);
    expect(md).not.toContain('owner@irontemple.in');
    expect(md).not.toContain('9876543210');
  });

  it('throws 404 when gym record does not exist', async () => {
    const moduleRef = await createGymsDetailTestHarness({
      readRepo: {
        fetchGymOverviewRows: jest.fn().mockResolvedValue({ gym: null, activities: [] }),
      },
    });
    const service = moduleRef.get(SuperadminGymsDetailOrchestratorService);

    await expect(
      service.getBusinessOverview('550e8400-e29b-41d4-a716-446655440999'),
    ).rejects.toThrow(SuperadminGymDetailNotFoundException);
  });
});
