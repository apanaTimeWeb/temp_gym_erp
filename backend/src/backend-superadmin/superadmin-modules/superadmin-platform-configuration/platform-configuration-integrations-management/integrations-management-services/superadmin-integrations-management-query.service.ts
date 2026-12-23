// RESPONSIBILITY: CQRS read service aggregating active tenants, integrations, outbox webhooks, and masked keys in parallel (Rule 75).
// FLOW: QueryController -> SuperadminIntegrationsManagementQueryService -> ReadRepo -> IntegrationsOverviewPayload.

import { Injectable } from '@nestjs/common';

import { SuperadminIntegrationsManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-read.repository';

import type { IntegrationsOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';

/** Read service serving GET /api/v1/superadmin/integrations with zero fake rows. */
@Injectable()
export class SuperadminIntegrationsManagementQueryService {
  constructor(private readonly readRepo: SuperadminIntegrationsManagementReadRepository) {}

  /** Fetches tenants, integrations, webhooks, and masked API keys in parallel without fan-out joins. */
  async getOverview(): Promise<IntegrationsOverviewPayload> {
    const [tenants, integrations, webhooks, keys] = await Promise.all([
      this.readRepo.listActiveTenants(),
      this.readRepo.listIntegrations(),
      this.readRepo.listWebhookOutbox(),
      this.readRepo.listApiKeys(),
    ]);
    return { tenants, integrations, webhooks, keys };
  }
}
