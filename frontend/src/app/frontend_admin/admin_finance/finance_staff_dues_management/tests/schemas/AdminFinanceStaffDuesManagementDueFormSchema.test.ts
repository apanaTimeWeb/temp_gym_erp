// RESPONSIBILITY: Defines regression tests for AdminFinanceStaffDuesManagementDueFormSchema.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_finance/finance_staff_dues_management/tests/schemas/AdminFinanceStaffDuesManagementDueFormSchema.test.ts)

import { describe, expect, it } from 'vitest';
import { adminFinanceStaffDuesManagementDueFormSchema } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/schemas/AdminFinanceStaffDuesManagementDueFormSchema';
import { staffSchema } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/schemas/AdminFinanceStaffDuesManagementSchemas';

describe('AdminHrDueFormSchema', () => {
  it('accepts a valid due-payment payload', () => {
    const result = adminFinanceStaffDuesManagementDueFormSchema.safeParse({ staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', amount: 3500, notes: 'Monthly due', paymentMode: 'Bank Transfer' });
    expect(result.success).toBe(true);
  });

  it('accepts decimal-safe major amounts and rejects more than two decimals', () => {
    const base = { staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', notes: '', paymentMode: 'Cash' };
    for (const amount of [0.01, 1.15, 2.55, 35]) expect(adminFinanceStaffDuesManagementDueFormSchema.safeParse({ ...base, amount }).success).toBe(true);
    for (const amount of [1.234, 0.001]) expect(adminFinanceStaffDuesManagementDueFormSchema.safeParse({ ...base, amount }).success).toBe(false);
  });

  it('rejects zero amount and unsupported payment modes', () => {
    const result = adminFinanceStaffDuesManagementDueFormSchema.safeParse({ staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', amount: 0, notes: '', paymentMode: 'Wallet' });
    expect(result.success).toBe(false);
  });

  it('rejects a payment mode outside the shared option contract', () => {
    const result = adminFinanceStaffDuesManagementDueFormSchema.safeParse({ staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', amount: 500, notes: '', paymentMode: 'Crypto' });
    expect(result.success).toBe(false);
  });

  it('normalizes backend uppercase salaryType enums (BUG-0139)', () => {
    const baseStaff = {
      id: 'c2000000-0000-4000-8000-000000000002',
      name: 'Neha Nair',
      email: 'neha@phase1.test',
      phone: '9876543210',
      role: 'General Trainer',
      salary: 3000000,
      branch: 'Phase1 HQ',
      gender: 'FEMALE',
      joinDate: '2026-01-01',
      isActive: true,
    };
    const monthly = staffSchema.safeParse({ ...baseStaff, salaryType: 'MONTHLY' });
    const daily = staffSchema.safeParse({ ...baseStaff, salaryType: 'DAILY' });
    expect(monthly.success && monthly.data.salaryType).toBe('Monthly');
    expect(daily.success && daily.data.salaryType).toBe('Daily');
  });

  it('rejects invalid salaryType values', () => {
    const result = staffSchema.safeParse({
      id: 'c2000000-0000-4000-8000-000000000002',
      name: 'Neha Nair',
      email: 'neha@phase1.test',
      phone: '9876543210',
      role: 'General Trainer',
      salary: 3000000,
      branch: 'Phase1 HQ',
      gender: 'FEMALE',
      joinDate: '2026-01-01',
      isActive: true,
      salaryType: 'WEEKLY',
    });
    expect(result.success).toBe(false);
  });
});
