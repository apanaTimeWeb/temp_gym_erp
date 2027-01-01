// RESPONSIBILITY: Standalone NestJS testing harness for gyms-detail offline tests (Gate 8).
// FLOW: Jest specs -> createGymsDetailTestHarness().

import { Test, type TestingModule } from '@nestjs/testing';

import { SuperadminGymsDetailQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-controllers/superadmin-gyms-detail-query.controller';
import { SuperadminGymsDetailReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-repositories/superadmin-gyms-detail-read.repository';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';

/** Compiles gyms-detail TestingModule offline with mocked ReadRepo. */
export async function createGymsDetailTestHarness(overrides: {
  readRepo: Partial<SuperadminGymsDetailReadRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminGymsDetailQueryController],
    providers: [
      SuperadminGymsDetailOrchestratorService,
      { provide: SuperadminGymsDetailReadRepository, useValue: overrides.readRepo },
    ],
  }).compile();
}
