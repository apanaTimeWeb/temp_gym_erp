// RESPONSIBILITY: Regression tests for Unit 33 BE-to-FE schema/URL parity, sticky z-index ladder (Table & CrossGymView), and ConfirmModal z-30/Escape.
// DATA FLOW: Controlled BE-shaped blacklist payloads -> Table/CrossGymView/ConfirmModal -> assertions -> zero network/DB.

import type { AnchorHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminBlacklistTable from '@/app/frontend_admin/admin_members/members_blacklist_management/components/table/AdminMembersBlacklistManagementTable';
import AdminBlacklistCrossGymView from '@/app/frontend_admin/admin_members/members_blacklist_management/components/cross_gym_view/AdminMembersBlacklistManagementCrossGymView';
import AdminConfirmModal from '@/app/frontend_admin/admin_members/members_blacklist_management/components/feedback/AdminMembersBlacklistManagementConfirmModal';
import { ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API } from '@/app/frontend_admin/admin_members/members_blacklist_management/config/admin_members_blacklist_management.url_config';
import { blacklistedMemberSchema } from '@/app/frontend_admin/admin_members/members_blacklist_management/schemas/AdminMembersBlacklistManagementSchemas';

const { mockUseLogic } = vi.hoisted(() => ({ mockUseLogic: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/app/frontend_admin/admin_members/members_blacklist_management/hooks/useAdminMembersBlacklistManagementLogic', () => ({ useAdminBlacklistLogic: () => mockUseLogic() }));

const BE_GLOBAL = {
  id: '70000000-0000-4000-8000-000000000001',
  memberId: '70000000-0000-4000-8000-000000000002',
  memberName: 'Fixture Blocked Member',
  memberPhone: '98****3210',
  memberEmail: 'b***@example.test',
  reason: 'Repeated property damage at reception area',
  blacklistedBy: 'ADMIN',
  blacklistedAt: '2026-12-23',
  scope: 'GLOBAL',
  assignedGyms: ['all'],
  assignedGymNames: ['All Gyms'],
  isActive: true,
};

const BE_SPECIFIC = {
  ...BE_GLOBAL,
  id: '70000000-0000-4000-8000-000000000003',
  scope: 'SPECIFIC',
  assignedGyms: ['11111111-1111-4111-8111-111111111101'],
  assignedGymNames: ['Main Branch'],
};

describe('Unit 33 parity, sticky z-index, and ConfirmModal regressions', () => {
  it('normalizes BE uppercase GLOBAL/SPECIFIC scope and aligns URL config 1:1', () => {
    expect(blacklistedMemberSchema.parse(BE_GLOBAL).scope).toBe('global');
    expect(blacklistedMemberSchema.parse(BE_SPECIFIC).scope).toBe('specific');
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.base).toBe('/api/v1/admin/blacklist');
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.kpis).toBe('/api/v1/admin/blacklist/kpis');
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.remove('id-1')).toBe('/api/v1/admin/blacklist/id-1/remove');
    expect(ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API.propagate('id-1')).toBe('/api/v1/admin/blacklist/id-1/propagate');
  });

  it('enforces sticky th z-10 and drops z-10 from sticky tbody td in Table and CrossGymView', () => {
    const parsedGlobal = blacklistedMemberSchema.parse(BE_GLOBAL);
    const parsedSpecific = blacklistedMemberSchema.parse(BE_SPECIFIC);
    mockUseLogic.mockReturnValue({
      members: [parsedGlobal],
      gymSpecificEntries: [parsedSpecific],
      status: 'success',
      crossGymStatus: 'success',
      crossGymError: null,
      retry: vi.fn(),
      retryCrossGym: vi.fn(),
      removeFromBlacklist: vi.fn(),
      toggleBlacklist: vi.fn(),
      propagateToAllBranches: vi.fn(),
      propagating: false,
      currentPage: 1,
      setCurrentPage: vi.fn(),
      totalPages: 1,
      totalItems: 1,
      crossGymTotalItems: 1,
      crossGymTotalPages: 1,
    });
    const tableView = render(<AdminBlacklistTable />);
    expect(tableView.container.querySelector('thead th')?.className).toContain('z-10');
    expect(tableView.container.querySelector('thead th')?.className).not.toContain('z-20');
    expect(tableView.container.querySelector('tbody td')?.className).not.toContain('z-10');
    tableView.unmount();

    const crossView = render(<AdminBlacklistCrossGymView />);
    expect(crossView.container.querySelector('thead th')?.className).toContain('z-10');
    expect(crossView.container.querySelector('thead th')?.className).not.toContain('z-20');
    expect(crossView.container.querySelector('tbody td')?.className).not.toContain('z-10');
  });

  it('renders ConfirmModal overlay at z-30 and cancels on Escape', () => {
    const onCancel = vi.fn();
    render(
      <AdminConfirmModal
        isOpen
        title="Remove ban"
        message="Confirm removal"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    const dialog = screen.getByTestId('admin_navigation-admin-confirm-modal-open');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
