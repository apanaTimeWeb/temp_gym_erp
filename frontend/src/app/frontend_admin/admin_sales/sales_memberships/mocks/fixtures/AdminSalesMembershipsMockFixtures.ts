// RESPONSIBILITY: Fixtures for the Sales all-memberships endpoint only.
import { ADMIN_SALES_MEMBERSHIP_STATUS } from '@/app/frontend_admin/admin_sales/sales_memberships/constants/AdminSalesMembershipsConstants';
import type { Member } from '@/app/frontend_admin/admin_sales/sales_memberships/types/AdminSalesMembershipsTypes';
export const MOCK_ADMIN_ALL_MEMBERSHIPS: Member[] = [
  {
    id: '6cc780ba-3248-4071-b98a-9e15abd4d129', name: 'Neha Gupta', email: 'neha@example.com', phone: '9876543211', gender: 'Female',
    branch: 'Bandra West', planId: '33333333-3333-4333-8333-333333333302', plan: { id: '33333333-3333-4333-8333-333333333302', name: 'Quarterly Classic', tier: 'Silver' },
    billingCycle: 'quarterly', status: ADMIN_SALES_MEMBERSHIP_STATUS.ACTIVE, joinDate: '2026-08-01', expiryDate: '2026-11-15',
    paidAmount: 4000, pendingAmount: 0, createdAt: '2026-08-01T10:00:00Z',
  },
  {
    id: 'a1a4b09e-ac20-4c46-8cd5-88235afc93a8', name: 'Aman Singh', email: 'aman@example.com', phone: '9876543212', gender: 'Male',
    branch: 'Andheri East', planId: '33333333-3333-4333-8333-333333333301', plan: { id: '33333333-3333-4333-8333-333333333301', name: 'Annual Pro', tier: 'Gold' },
    billingCycle: 'annual', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-01-10', expiryDate: '2026-10-10',
    paidAmount: 12000, pendingAmount: 0, createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'ee28286e-5ebc-4506-87d2-361c75ef2d91', name: 'Priya Nair', email: 'priya@example.com', phone: '9876543213', gender: 'Female',
    branch: 'Powai', planId: '33333333-3333-4333-8333-333333333303', plan: { id: '33333333-3333-4333-8333-333333333303', name: 'Monthly Flex', tier: 'Bronze' },
    billingCycle: 'monthly', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-09-01', expiryDate: '2026-10-12',
    paidAmount: 1500, pendingAmount: 0, createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: '1c3a9323-d638-4ece-928b-f312ad01873b', name: 'Rohit Das', email: 'rohit@example.com', phone: '9876543214', gender: 'Male',
    branch: 'Thane', planId: '33333333-3333-4333-8333-333333333302', plan: { id: '33333333-3333-4333-8333-333333333302', name: 'Quarterly Classic', tier: 'Silver' },
    billingCycle: 'quarterly', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-05-01', expiryDate: '2026-08-01',
    paidAmount: 4000, pendingAmount: 0, createdAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '2d990f8c-de01-4480-984b-8df872f20998', name: 'Sneha Patel', email: 'sneha@example.com', phone: '9876543215', gender: 'Female',
    branch: 'Andheri East', planId: '33333333-3333-4333-8333-333333333301', plan: { id: '33333333-3333-4333-8333-333333333301', name: 'Annual Pro', tier: 'Gold' },
    billingCycle: 'annual', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-02-01', expiryDate: '2026-10-05',
    paidAmount: 12000, pendingAmount: 0, createdAt: '2026-02-01T10:00:00Z',
  },
  {
    id: '21662b1b-a3ff-43c0-82c8-a4a6424801bc', name: 'Karan Mehta', email: 'karan@example.com', phone: '9876543216', gender: 'Male',
    branch: 'Bandra West', planId: '33333333-3333-4333-8333-333333333302', plan: { id: '33333333-3333-4333-8333-333333333302', name: 'Quarterly Classic', tier: 'Silver' },
    billingCycle: 'quarterly', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-07-01', expiryDate: '2026-09-25',
    paidAmount: 4000, pendingAmount: 500, createdAt: '2026-07-01T10:00:00Z',
  },
  {
    id: '5970cc37-b9f5-48cf-93f0-fdc2e73a9aa2', name: 'Meera Joshi', email: 'meera@example.com', phone: '9876543217', gender: 'Female',
    branch: 'Powai', planId: '33333333-3333-4333-8333-333333333303', plan: { id: '33333333-3333-4333-8333-333333333303', name: 'Monthly Flex', tier: 'Bronze' },
    billingCycle: 'monthly', status: ADMIN_SALES_MEMBERSHIP_STATUS.ACTIVE, joinDate: '2026-09-15', expiryDate: '2026-12-01',
    paidAmount: 1500, pendingAmount: 0, createdAt: '2026-09-15T10:00:00Z',
  },
  {
    id: '762b9137-bdc5-40ad-88f9-6f7055b7fda4', name: 'Vikas Jain', email: 'vikas@example.com', phone: '9876543218', gender: 'Male',
    branch: 'Thane', planId: '33333333-3333-4333-8333-333333333301', plan: { id: '33333333-3333-4333-8333-333333333301', name: 'Annual Pro', tier: 'Gold' },
    billingCycle: 'annual', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2025-12-01', expiryDate: '2026-09-20',
    paidAmount: 12000, pendingAmount: 1000, createdAt: '2025-12-01T10:00:00Z',
  },
  {
    id: 'be751db3-5f43-477a-a026-9ade2505ec93', name: 'Anita Roy', email: 'anita@example.com', phone: '9876543219', gender: 'Female',
    branch: 'Andheri East', planId: '33333333-3333-4333-8333-333333333302', plan: { id: '33333333-3333-4333-8333-333333333302', name: 'Quarterly Classic', tier: 'Silver' },
    billingCycle: 'quarterly', status: ADMIN_SALES_MEMBERSHIP_STATUS.ACTIVE, joinDate: '2026-08-15', expiryDate: '2026-10-25',
    paidAmount: 4000, pendingAmount: 0, createdAt: '2026-08-15T10:00:00Z',
  },
  {
    id: '0cb3f71c-30c5-4a39-848d-beca5153a52d', name: 'Dev Malhotra', email: 'dev@example.com', phone: '9876543220', gender: 'Male',
    branch: 'Bandra West', planId: '33333333-3333-4333-8333-333333333303', plan: { id: '33333333-3333-4333-8333-333333333303', name: 'Monthly Flex', tier: 'Bronze' },
    billingCycle: 'monthly', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2026-09-01', expiryDate: '2026-10-01',
    paidAmount: 1500, pendingAmount: 0, createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: '974588c3-1920-4569-b6de-20e055586e69', name: 'Isha Kapoor', email: 'isha@example.com', phone: '9876543221', gender: 'Female',
    branch: 'Andheri East', planId: '33333333-3333-4333-8333-333333333301', plan: { id: '33333333-3333-4333-8333-333333333301', name: 'Annual Pro', tier: 'Gold' },
    billingCycle: 'annual', status: ADMIN_SALES_MEMBERSHIP_STATUS.EXPIRED, joinDate: '2025-09-01', expiryDate: '2026-08-31',
    paidAmount: 12000, pendingAmount: 0, createdAt: '2025-09-01T10:00:00Z',
  },
];


// --- From AdminSettingsMockData.ts ---
