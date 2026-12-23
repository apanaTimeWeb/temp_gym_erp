// RESPONSIBILITY: Unit tests for enum mapping, derived statuses, bounds validation, and Orchestrator invariants (Gate 8).
// FLOW: Jest -> Domain/Mapper + Orchestrator -> strict assertions.

import { deriveWireCouponStatus } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-domain/superadmin-billing-coupons-management.domain';
import { SuperadminCouponInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import { mapCouponsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-mappers/superadmin-billing-coupons-management-rag.mapper';
import { SuperadminBillingCouponsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-mappers/superadmin-billing-coupons-management.mapper';
import { SuperadminBillingCouponsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-services/superadmin-billing-coupons-orchestrator.service';

import type { SuperadminBillingCouponsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-lifecycle.repository';
import type { SuperadminBillingCouponsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-write.repository';
import type { RawPlatformCouponRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

const BASE_ROW: RawPlatformCouponRow = {
  id: '99999999-9999-4999-8999-999999999901',
  code: 'FLAT500',
  discount_type: 'FLAT',
  discount_value_minor: 50000,
  discount_percent: 0,
  currency: 'INR',
  valid_from: new Date('2026-12-01T00:00:00.000Z'),
  valid_until: new Date('2027-12-31T23:59:59.999Z'),
  max_uses: 10,
  used_count: 10,
  status: 'ACTIVE',
  deleted_at: null,
  created_at: new Date('2026-12-01T00:00:00.000Z'),
  updated_at: new Date('2026-12-01T00:00:00.000Z'),
};

describe('billing-coupons-management unit suite', () => {
  const now = new Date('2026-12-23T12:00:00.000Z');

  it('derives INACTIVE, EXPIRED, DEPLETED, and ACTIVE honestly and maps FLAT<->EXACT', () => {
    expect(deriveWireCouponStatus('DISABLED', 0, 10, new Date('2027-01-01'), now)).toBe('INACTIVE');
    expect(deriveWireCouponStatus('ACTIVE', 0, 10, new Date('2026-01-01'), now)).toBe('EXPIRED');
    expect(deriveWireCouponStatus('ACTIVE', 10, 10, new Date('2027-01-01'), now)).toBe('DEPLETED');
    expect(deriveWireCouponStatus('ACTIVE', 5, 10, new Date('2027-01-01'), now)).toBe('ACTIVE');

    const wire = SuperadminBillingCouponsMapper.toWire(
      SuperadminBillingCouponsMapper.toDomain(BASE_ROW, now),
    );
    expect(wire.discountType).toBe('EXACT');
    expect(wire.discountValue).toBe(50000);
    expect(wire.status).toBe('DEPLETED');
    expect(mapCouponsToRag([wire])).toContain('FLAT500');
    expect(mapCouponsToRag([])).toContain('No coupons match');
  });

  it('rejects percentage > 100, past expiry date, impossible date, and empty update payload', async () => {
    const orchestrator = new SuperadminBillingCouponsOrchestratorService(
      {} as MasterDataSourceProvider,
      {} as UnitOfWorkService,
      {} as IdempotencyService,
      { getRequestId: () => 'req-1' } as TenantContextService,
      {} as SuperadminBillingCouponsWriteRepository,
      {} as SuperadminBillingCouponsLifecycleRepository,
    );

    await expect(
      orchestrator.createCoupon(
        'actor-1',
        { discountType: 'PERCENTAGE', discountValue: 120, maxUses: 10, expiryDate: '2027-12-31' },
        '11111111-1111-4111-8111-111111111111',
      ),
    ).rejects.toBeInstanceOf(SuperadminCouponInvalidPayloadException);

    await expect(
      orchestrator.createCoupon(
        'actor-1',
        { discountType: 'EXACT', discountValue: 1000, maxUses: 5, expiryDate: '2026-02-31' },
        '11111111-1111-4111-8111-111111111111',
      ),
    ).rejects.toBeInstanceOf(SuperadminCouponInvalidPayloadException);

    await expect(
      orchestrator.createCoupon(
        'actor-1',
        { discountType: 'EXACT', discountValue: 1000, maxUses: 5, expiryDate: '2020-01-01' },
        '11111111-1111-4111-8111-111111111111',
      ),
    ).rejects.toBeInstanceOf(SuperadminCouponInvalidPayloadException);

    await expect(
      orchestrator.updateCoupon('actor-1', BASE_ROW.id, {}, '11111111-1111-4111-8111-111111111111'),
    ).rejects.toBeInstanceOf(SuperadminCouponInvalidPayloadException);
  });
});
