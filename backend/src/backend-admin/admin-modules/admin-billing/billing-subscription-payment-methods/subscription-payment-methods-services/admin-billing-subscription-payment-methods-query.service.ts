// RESPONSIBILITY: Fail-closed query service returning PCI-safe masked payment methods with scoped Redis cache (Rules 0G, 35, 106).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + ReadRepo -> PaymentMethodWire[].

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { PAYMENT_METHODS_CACHE_CONFIG } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import { PaymentMethodsQueryFailedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-exceptions/admin-billing-subscription-payment-methods.exceptions';
import { mapPaymentMethodRowToWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-mappers/admin-billing-subscription-payment-methods.mapper';
import { AdminBillingSubscriptionPaymentMethodsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-read.repository';

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingSubscriptionPaymentMethodsQueryService {
  private readonly logger = new Logger(AdminBillingSubscriptionPaymentMethodsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingSubscriptionPaymentMethodsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Returns active tokenized payment methods with UPI/card masking and scoped cache. */
  async fetchPaymentMethods(): Promise<PaymentMethodWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(
      PAYMENT_METHODS_CACHE_CONFIG.NAMESPACE,
      gymId,
      PAYMENT_METHODS_CACHE_CONFIG.LIST_PREFIX,
    );

    try {
      const cached = await this.redisCache.get<PaymentMethodWire[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const rows = await this.readRepo.findActiveByGym(gymId);
      const mapped = rows.map(mapPaymentMethodRowToWire);
      await this.redisCache.set(cacheKey, mapped, PAYMENT_METHODS_CACHE_CONFIG.TTL_SECONDS);
      return mapped;
    } catch (error) {
      this.logger.error(
        `Payment methods query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new PaymentMethodsQueryFailedException();
    }
  }
}
