// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_finance/finance_subscription_invoices/mocks/fixtures/AdminSubscriptionsManagementMockFixtures.ts)
import { ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES, ADMIN_SUBSCRIPTIONS_STATUS_VALUES } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants';
// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin subscriptions feature.
import type { CurrentSubscription } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';
import type { SubscriptionKPIData } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin subscriptions feature.

export const MOCK_CURRENT_SUBSCRIPTION: CurrentSubscription = {
  planId: '33333333-3333-4333-8333-333333333402',
  planName: 'Growth',
  tier: 'growth',
  monthlyPrice: 4999,
  annualPrice: 49990,
  billingCycle: 'monthly',
  status: ADMIN_SUBSCRIPTIONS_STATUS_VALUES.ACTIVE,
  currentPeriodStart: '2026-06-01',
  currentPeriodEnd: '2026-06-30',
  nextBillingDate: '2026-07-01',
  autoRenew: true,
  gymCount: 3,
  memberLimit: 500,
  staffLimit: 25,
  storageGb: 50,
};

import type { SaaSPlan, Invoice, PaymentMethod } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

export const MOCK_ADMIN_SUBSCRIPTION_INVOICE_PDF_URL = 'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iaiA8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4gZW5kb2JqCjIgMCBvYmogPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUiBdIC9Db3VudCAxID4+IGVuZG9iagozIDAgb2JqIDw8IC9UeXBlIC9QYWdlIC9QYXJlbnQgMiAwIFIgL01lZGlhQm94IFswIDAgNTk1LjI4IDg0MS44OV0gL0NvbnRlbnRzIDQgMCBSID4+IGVuZG9iago0IDAgb2JqIDw8IC9MZW5ndGggNDkgPj4gc3RyZWFtCkJUIAovRjEgMTIgVGYKNTAgNzkwIFRkCihTbWFydCBHeW0gMzYwIEZha3RlZCBJbnZvaWNlKSBUagpFVAplbmRzdHJlYW0gZW5kb2JqCjUgMCBvYmogPDwgPj4gZW5kb2JqCnhyZWYKNCAwMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwNjMgMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAxMTQgMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAyMTUgMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAzMTQgMDAwMDAwMDAwIDY1NTM1IGYgCnRyYWlsZXIKPDwgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjM0MAolJUVPRg==';

export const MOCK_SAAS_PLANS: SaaSPlan[] = [
  {
    id: '33333333-3333-4333-8333-333333333401',
    name: 'Starter',
    tier: 'starter',
    monthlyPrice: 1999,
    annualPrice: 19990,
    gymLimit: 1,
    memberLimit: 100,
    staffLimit: 5,
    storageGb: 10,
    features: ['1 Gym Branch', 'Up to 100 Members', '5 Staff Accounts', '10 GB Storage', 'Basic Reports', 'Email Support'],
    isPopular: false,
    isCurrent: false,
  },
  {
    id: '33333333-3333-4333-8333-333333333402',
    name: 'Growth',
    tier: 'growth',
    monthlyPrice: 4999,
    annualPrice: 49990,
    gymLimit: 5,
    memberLimit: 500,
    staffLimit: 25,
    storageGb: 50,
    features: ['Up to 5 Gym Branches', 'Up to 500 Members', '25 Staff Accounts', '50 GB Storage', 'Advanced Reports', 'Bulk Communications', 'Coupons & Discounts', 'Priority Support'],
    isPopular: true,
    isCurrent: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333403',
    name: 'Pro',
    tier: 'pro',
    monthlyPrice: 9999,
    annualPrice: 99990,
    gymLimit: 15,
    memberLimit: 2000,
    staffLimit: 100,
    storageGb: 200,
    features: ['Up to 15 Gym Branches', 'Up to 2,000 Members', '100 Staff Accounts', '200 GB Storage', 'Full Analytics Suite', 'Data Export (CSV/Excel/PDF)', 'Gym Health Alerts', 'Gym Comparison', 'Dedicated Account Manager', '24/7 Support'],
    isPopular: false,
    isCurrent: false,
  },
  {
    id: '33333333-3333-4333-8333-333333333404',
    name: 'Enterprise',
    tier: 'enterprise',
    monthlyPrice: 0,
    annualPrice: 0,
    gymLimit: 999,
    memberLimit: 999999,
    staffLimit: 9999,
    storageGb: 1000,
    features: ['Unlimited Gym Branches', 'Unlimited Members', 'Unlimited Staff', '1 TB Storage', 'Custom Integrations', 'White-label Option', 'Uptime Guarantee', 'Dedicated Infrastructure', 'Custom Contracts'],
    isPopular: false,
    isCurrent: false,
  },
];

export const MOCK_INVOICES: Invoice[] = [
  { id: '29a14c05-ef8c-4898-b51f-908fb915f304', invoiceNo: 'INV-2025-006', date: '2026-06-01T00:00:00.000Z', dueDate: '2026-06-07T00:00:00.000Z', currency: 'INR', amount: 499900, amountMinor: '499900', subtotalMinor: '423644', discountMinor: '0', taxMinor: '76256', taxAmount: 76256, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Growth',  billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '0c4ab5b7-4eae-4475-917f-c398bd5b9d10', invoiceNo: 'INV-2025-005', date: '2026-05-01T00:00:00.000Z', dueDate: '2026-05-07T00:00:00.000Z', currency: 'INR', amount: 499900, amountMinor: '499900', subtotalMinor: '423644', discountMinor: '0', taxMinor: '76256', taxAmount: 76256, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Growth',  billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '4cde7c3c-6e58-422d-9b79-5bae5284d970', invoiceNo: 'INV-2025-004', date: '2026-04-01T00:00:00.000Z', dueDate: '2026-04-07T00:00:00.000Z', currency: 'INR', amount: 499900, amountMinor: '499900', subtotalMinor: '423644', discountMinor: '0', taxMinor: '76256', taxAmount: 76256, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Growth',  billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: 'add9a34f-1ac7-45b3-b512-64df4624fe31', invoiceNo: 'INV-2025-003', date: '2026-03-01T00:00:00.000Z', dueDate: '2026-03-07T00:00:00.000Z', currency: 'INR', amount: 499900, amountMinor: '499900', subtotalMinor: '423644', discountMinor: '0', taxMinor: '76256', taxAmount: 76256, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Growth',  billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '3accc648-fab9-4351-a8a2-57b08d3e5574', invoiceNo: 'INV-2025-002', date: '2026-02-01T00:00:00.000Z', dueDate: '2026-02-07T00:00:00.000Z', currency: 'INR', amount: 499900, amountMinor: '499900', subtotalMinor: '423644', discountMinor: '0', taxMinor: '76256', taxAmount: 76256, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Growth',  billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '81f3be4e-3f02-4d3c-9d76-cdae4bd68315', invoiceNo: 'INV-2025-001', date: '2026-01-01T00:00:00.000Z', dueDate: '2026-01-07T00:00:00.000Z', currency: 'INR', amount: 399900, amountMinor: '399900', subtotalMinor: '338898', discountMinor: '0', taxMinor: '61002', taxAmount: 61002, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Starter', billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '6d2416f6-043a-4a81-be75-18b4cce50c48', invoiceNo: 'INV-2024-012', date: '2026-12-01T00:00:00.000Z', dueDate: '2026-12-07T00:00:00.000Z', currency: 'INR', amount: 399900, amountMinor: '399900', subtotalMinor: '338898', discountMinor: '0', taxMinor: '61002', taxAmount: 61002, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.FAILED,  planName: 'Starter', billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
  { id: '650f714d-b48e-4d26-bbb7-737280817743', invoiceNo: 'INV-2024-011', date: '2026-11-01T00:00:00.000Z', dueDate: '2026-11-07T00:00:00.000Z', currency: 'INR', amount: 399900, amountMinor: '399900', subtotalMinor: '338898', discountMinor: '0', taxMinor: '61002', taxAmount: 61002, status: ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES.PAID,    planName: 'Starter', billingCycle: 'monthly', pdfUrl: '', hasPdf: true },
];

export const MOCK_PAYMENT_METHODS: PaymentMethod[] = [
  { id: '43885930-a171-4af2-8c9b-821cfefd73d7', type: 'card', last4: '4242', brand: 'Visa',       expiryMonth: 12, expiryYear: 2027, isDefault: true  },
  { id: '093468ee-c6e3-432b-87a1-993fc77cd9e3', type: 'upi',  upiId: 'gymsmart@okaxis',                                              isDefault: false },
  { id: '66351436-cf29-41f3-801e-fb0a7614c2e4', type: 'card', last4: '5555', brand: 'Mastercard', expiryMonth: 8,  expiryYear: 2026, isDefault: false },
];



// Deterministic expanded development fixtures keep list/table pagination, search,
// sorting and filter states populated without embedding fallback data in components.

export const MOCK_SUBSCRIPTION_KPI: SubscriptionKPIData = {
  currentPlan: 'Growth',
  monthlySpend: 4999,
  totalInvoices: 8,
  nextBillingAmount: 4999,
  daysUntilRenewal: 11,
  savedWithAnnual: 9998,
};
