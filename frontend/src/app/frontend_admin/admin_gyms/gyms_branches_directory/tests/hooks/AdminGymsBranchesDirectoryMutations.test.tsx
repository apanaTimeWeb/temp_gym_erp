import { describe, expect, it } from 'vitest';
import { branchFormSchema, branchStatusFormSchema } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import { createBranchIdempotencyKey } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryIdempotency';

const VALID_FORM = {
  name: 'Andheri West Branch',
  code: 'mum-aw-01',
  gstNumber: '27AABCU9603R1ZM',
  phone: '+919876543210',
  email: 'andheri@gym.example',
  address: '101 Link Road',
  city: 'Mumbai',
  state: 'Maharashtra',
  openingTime: '06:00',
  closingTime: '22:00',
  maxCapacity: '200',
  timezone: 'Asia/Kolkata',
  currency: 'inr',
  isPrimary: false,
};

describe('AdminGymsBranchesDirectory management contracts', () => {
  it('exposes paired create/update/status API endpoints', () => {
    expect(ADMIN_GYMS_BRANCHES_DIRECTORY_API.create).toBe('/api/v1/admin/branches');
    expect(ADMIN_GYMS_BRANCHES_DIRECTORY_API.update('abc-123')).toBe('/api/v1/admin/branches/abc-123');
    expect(ADMIN_GYMS_BRANCHES_DIRECTORY_API.updateStatus('abc-123')).toBe('/api/v1/admin/branches/abc-123/status');
  });

  it('normalizes uppercase code/currency and accepts valid branch form', () => {
    const parsed = branchFormSchema.safeParse(VALID_FORM);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe('MUM-AW-01');
      expect(parsed.data.currency).toBe('INR');
    }
  });

  it('rejects identical opening/closing times, bad code, and out-of-range capacity', () => {
    expect(branchFormSchema.safeParse({ ...VALID_FORM, closingTime: '06:00' }).success).toBe(false);
    expect(branchFormSchema.safeParse({ ...VALID_FORM, code: 'bad code!' }).success).toBe(false);
    expect(branchFormSchema.safeParse({ ...VALID_FORM, maxCapacity: '-5' }).success).toBe(false);
    expect(branchFormSchema.safeParse({ ...VALID_FORM, maxCapacity: '100001' }).success).toBe(false);
    expect(branchFormSchema.safeParse({ ...VALID_FORM, name: 'A' }).success).toBe(false);
  });

  it('enforces max reason length in status modal schema', () => {
    expect(branchStatusFormSchema.safeParse({ reason: 'Renovation' }).success).toBe(true);
    expect(branchStatusFormSchema.safeParse({ reason: 'x'.repeat(301) }).success).toBe(false);
  });

  it('generates UUIDv4 idempotency keys', () => {
    const key = createBranchIdempotencyKey();
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });
});
