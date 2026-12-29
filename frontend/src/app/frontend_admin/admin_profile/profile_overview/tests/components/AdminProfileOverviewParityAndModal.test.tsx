// RESPONSIBILITY: Regression tests for Unit 35 BE-to-FE schema/URL parity and ConfirmModal z-30/Escape contract.
// DATA FLOW: Controlled BE-shaped profile payload -> Zod/ConfirmModal -> assertions -> zero network/DB.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminConfirmModal from '@/app/frontend_admin/admin_profile/profile_overview/components/feedback/AdminProfileOverviewConfirmModal';
import { ADMIN_PROFILE_OVERVIEW_API } from '@/app/frontend_admin/admin_profile/profile_overview/config/admin_profile_overview.url_config';
import { adminProfileDataSchema, adminProfilePasswordUpdateResponseSchema } from '@/app/frontend_admin/admin_profile/profile_overview/schemas/AdminProfileOverviewSchemas';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('Unit 35 parity and ConfirmModal regressions', () => {
  it('validates BE profile payload, null password response, and 1:1 URL config', () => {
    const parsed = adminProfileDataSchema.parse({
      id: '99999999-9999-4999-8999-999999999991',
      name: 'Aarav Mehta',
      email: 'aarav@gym.local',
      phone: '+91 9876543210',
      role: 'ADMIN',
      branchName: 'Downtown Main',
      joinedAt: '2026-01-10T06:00:00.000Z',
      avatarInitial: 'A',
    });
    expect(parsed.avatarInitial).toBe('A');
    expect(adminProfilePasswordUpdateResponseSchema.parse(null)).toBeNull();
    expect(ADMIN_PROFILE_OVERVIEW_API.fetchProfile).toBe('/api/v1/admin/adminProfile/fetchProfile');
    expect(ADMIN_PROFILE_OVERVIEW_API.updateProfile).toBe('/api/v1/admin/adminProfile/updateProfile');
    expect(ADMIN_PROFILE_OVERVIEW_API.updatePassword).toBe('/api/v1/admin/adminProfile/updatePassword');
  });

  it('renders ConfirmModal overlay at z-30 and cancels on Escape', () => {
    const onCancel = vi.fn();
    render(
      <AdminConfirmModal
        isOpen
        title="Discard changes"
        message="Confirm discard"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
    fireEvent.keyDown(overlay, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
