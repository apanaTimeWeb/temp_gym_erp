// RESPONSIBILITY: Standalone NestJS DI test harness mounting BillingSubscriptionPaymentMethods controllers with stubbed infra.
// FLOW: Unit tests -> createPaymentMethodsHarness() -> isolated controller/service/orchestrator invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminBillingSubscriptionPaymentMethodsCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-command.controller';
import { AdminBillingSubscriptionPaymentMethodsQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-query.controller';
import { AdminBillingSubscriptionPaymentMethodsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-read.repository';
import { AdminBillingSubscriptionPaymentMethodsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-write.repository';
import { AdminBillingSubscriptionPaymentMethodsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-orchestrator.service';
import { AdminBillingSubscriptionPaymentMethodsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-query.service';

export interface PaymentMethodsHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminBillingSubscriptionPaymentMethodsQueryController;
  readonly commandController: AdminBillingSubscriptionPaymentMethodsCommandController;
}

export interface PaymentMethodsHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly idempotency?: Partial<IdempotencyService>;
  readonly readRepo?: Partial<AdminBillingSubscriptionPaymentMethodsReadRepository>;
  readonly writeRepo?: Partial<AdminBillingSubscriptionPaymentMethodsWriteRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-billing/billing-subscription-payment-methods`. */
export async function createPaymentMethodsHarness(
  overrides: PaymentMethodsHarnessOverrides,
): Promise<PaymentMethodsHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AdminBillingSubscriptionPaymentMethodsQueryController,
      AdminBillingSubscriptionPaymentMethodsCommandController,
    ],
    providers: [
      AdminBillingSubscriptionPaymentMethodsQueryService,
      AdminBillingSubscriptionPaymentMethodsOrchestratorService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? {} },
      { provide: AdminBillingSubscriptionPaymentMethodsReadRepository, useValue: overrides.readRepo ?? {} },
      { provide: AdminBillingSubscriptionPaymentMethodsWriteRepository, useValue: overrides.writeRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminBillingSubscriptionPaymentMethodsQueryController),
    commandController: moduleRef.get(AdminBillingSubscriptionPaymentMethodsCommandController),
  };
}
