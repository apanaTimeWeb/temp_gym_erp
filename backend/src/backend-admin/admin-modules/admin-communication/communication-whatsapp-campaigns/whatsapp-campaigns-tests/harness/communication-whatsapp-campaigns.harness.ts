// RESPONSIBILITY: Standalone DI testing harness stubbing core slots + split repos for communication-whatsapp-campaigns.
// FLOW: Unit specs -> createCommCampaignsHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminCommCampaignsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-controllers/admin-communication-whatsapp-campaigns-query.controller';
import { AdminCommCampaignsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-read.repository';
import { AdminCommCampaignsRecipientRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-recipient.repository';
import { AdminCommCampaignsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-services/admin-communication-whatsapp-campaigns-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-tests/fixtures/admin-communication-whatsapp-campaigns-mock-scenarios';

export interface CommCampaignsHarness {
  readonly queryController: AdminCommCampaignsQueryController;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    listActiveTemplates: jest.Mock;
    countAudiences: jest.Mock;
  };
  readonly recipientRepo: { findRecipients: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock };
}

export async function createCommCampaignsHarness(gymId: string = FIXTURE_GYM_ID): Promise<CommCampaignsHarness> {
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    listActiveTemplates: jest.fn().mockResolvedValue([]),
    countAudiences: jest.fn().mockResolvedValue(undefined),
  };
  const recipientRepo = {
    findRecipients: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, suffix: string) => `cache:${ns}:${tenant}:${suffix}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminCommCampaignsQueryController],
    providers: [
      AdminCommCampaignsQueryService,
      { provide: AdminCommCampaignsReadRepository, useValue: readRepo },
      { provide: AdminCommCampaignsRecipientRepository, useValue: recipientRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-camp' } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryController: moduleRef.get(AdminCommCampaignsQueryController),
    readRepo,
    recipientRepo,
    redisCache,
  };
}
