// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_coupons/coupons_management/mocks/fixtures/AdminBillingCouponsManagementMockFixtures.ts)
import { COUPON_STATUS } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';
// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin coupons feature.
import type { Coupon, CouponBranchReference, CouponStatus, CouponsKPIData } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';

export const MOCK_COUPON_BRANCH_REFERENCES: CouponBranchReference[] = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Bandra West' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Powai' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Thane' },
];

export const MOCK_COUPONS: Coupon[] = [
  { id: '0e630a4d-4415-4d9a-a30e-27ae3c4757d2', code: 'WELCOME20', description: '20% off for new members', type: 'percentage', value: 20, minOrderAmount: 100000, maxDiscount: 50000, usageLimit: 200, usedCount: 87, assignedGyms: ['all'], assignedGymNames: ['All Gyms'], validFrom: '2026-01-01', validUntil: '2026-06-30', status: COUPON_STATUS.ACTIVE, createdAt: '2026-01-01' },
  { id: '9ab215c1-d66b-40a7-9050-f9e7a296ad7b', code: 'FLAT500', description: '500 flat off on annual plans', type: 'flat', value: 50000, minOrderAmount: 500000, maxDiscount: 50000, usageLimit: 100, usedCount: 43, assignedGyms: ['11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102'], assignedGymNames: ['Andheri East', 'Bandra West'], validFrom: '2026-01-15', validUntil: '2026-03-31', status: COUPON_STATUS.ACTIVE, createdAt: '2026-01-15' },
  { id: '33a754e7-0b01-4602-9d82-212b21d95a7c', code: 'SUMMER15', description: '15% summer discount', type: 'percentage', value: 15, minOrderAmount: 200000, maxDiscount: 80000, usageLimit: 150, usedCount: 150, assignedGyms: ['all'], assignedGymNames: ['All Gyms'], validFrom: '2026-05-01', validUntil: '2026-08-31', status: COUPON_STATUS.EXPIRED, createdAt: '2026-04-20' },
  { id: '1a3f50a6-a6b8-4156-bd11-12525cd609d2', code: 'POWAI10', description: '10% off at Powai branch', type: 'percentage', value: 10, minOrderAmount: 0, maxDiscount: 30000, usageLimit: 50, usedCount: 12, assignedGyms: ['11111111-1111-4111-8111-111111111103'], assignedGymNames: ['Powai'], validFrom: '2026-02-01', validUntil: '2026-04-30', status: COUPON_STATUS.ACTIVE, createdAt: '2026-01-28' },
  { id: 'b6db8e27-7088-49a2-b26a-0364f3ebf591', code: 'REFER200', description: '200 off for referrals', type: 'flat', value: 20000, minOrderAmount: 150000, maxDiscount: 20000, usageLimit: 500, usedCount: 231, assignedGyms: ['all'], assignedGymNames: ['All Gyms'], validFrom: '2026-01-01', validUntil: '2026-12-31', status: COUPON_STATUS.ACTIVE, createdAt: '2026-01-01' },
  { id: 'ad39ebc9-2b95-47a0-b33d-071786c2c1a6', code: 'THANE25', description: '25% off to boost Thane memberships', type: 'percentage', value: 25, minOrderAmount: 0, maxDiscount: 100000, usageLimit: 80, usedCount: 0, assignedGyms: ['11111111-1111-4111-8111-111111111104'], assignedGymNames: ['Thane'], validFrom: '2026-03-01', validUntil: '2026-05-31', status: COUPON_STATUS.INACTIVE, createdAt: '2026-02-20' },
];

export const MOCK_COUPONS_KPI: CouponsKPIData = {
  totalCoupons: 6,
  activeCoupons: 4,
  totalRedeemed: 523,
  revenueLost: 18450000,
};

export const MOCK_COUPONS_EXPANDED: Coupon[] = [
  ...MOCK_COUPONS,
  ...Array.from({ length: 10 }, (_, index) => {
    const n = index + 7;
    const base = MOCK_COUPONS[index % MOCK_COUPONS.length]!;
    return {
      ...base,
      id: `c${n}`,
      code: `GYM${100 + n}`,
      description: ['New member welcome offer', 'Annual renewal discount', 'Weekend promotion', 'Referral reward'][index % 4]!,
      value: base.type === 'flat' ? (5 + (index % 5) * 5) * 100 : 5 + (index % 5) * 5,
      usedCount: index % 6,
      validFrom: `2026-09-${String((index % 12) + 1).padStart(2, '0')}`,
      validUntil: `2026-10-${String((index % 20) + 1).padStart(2, '0')}`,
      status: ['active', 'inactive', 'expired'][index % 3] as CouponStatus,
      createdAt: `2026-09-${String((index % 12) + 1).padStart(2, '0')}T09:00:00Z`,
    };
  }),
];
