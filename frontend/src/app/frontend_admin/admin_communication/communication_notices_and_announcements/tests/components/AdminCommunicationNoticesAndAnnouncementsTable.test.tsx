// RESPONSIBILITY: Regression tests for announcements table sticky z-index hygiene, platform-notice read-only guard, and MSW branchId/UUID/201 parity.
// DATA FLOW: Controlled mocks/MSW -> Table component & handlers -> DOM/HTTP contract assertions.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import AdminCommunicationNoticesAndAnnouncementsTable from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/table/AdminCommunicationNoticesAndAnnouncementsTable';
import { adminAnnouncementsMockHandlers } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/mocks/handlers/AdminCommunicationNoticesAndAnnouncementsMockHandlers';
import { resetAdminAnnouncementsMockState } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/mocks/fixtures/AdminCommunicationNoticesAndAnnouncementsMockState';

const togglePin = vi.fn();
const openEdit = vi.fn();
const deleteAnnouncement = vi.fn();
const mockLogic = {
  paginated: [
    {
      id: '8670b182-57da-48b2-8047-9e599acda9a5',
      title: 'Platform Maintenance',
      body: 'Read-only platform notice body',
      priority: 'high' as const,
      status: 'active' as const,
      audience: ['all' as const],
      gymIds: ['11111111-1111-4111-8111-111111111101'],
      gymNames: ['Andheri East'],
      publishedAt: '2026-12-20T09:00:00Z',
      expiresAt: '2026-12-30T23:59:00Z',
      createdBy: 'SUPERADMIN',
      isPlatformNotice: true,
      createdAt: '2026-12-19T10:00:00Z',
      viewCount: 0,
      acknowledgedCount: 0,
      isPinned: false,
    },
  ],
  status: 'success' as const,
  error: null,
  retryAnnouncements: vi.fn(),
  openEdit,
  deleteAnnouncement,
  togglePin,
  currentPage: 1,
  setCurrentPage: vi.fn(),
  totalPages: 1,
  totalItems: 1,
};

const mockStore = {
  search: '',
  setSearch: vi.fn(),
  statusFilter: 'all',
  setStatusFilter: vi.fn(),
  priorityFilter: 'all',
  setPriorityFilter: vi.fn(),
  gymFilter: 'all',
  setGymFilter: vi.fn(),
};

vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsLogic', () => ({
  useAdminAnnouncementsLogic: () => mockLogic,
}));
vi.mock('@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsStore', () => ({
  useAdminAnnouncementsStore: () => mockStore,
}));

const server = setupServer(...adminAnnouncementsMockHandlers);
const base = 'https://mock.example/api/v1/admin/announcements';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => { togglePin.mockReset(); openEdit.mockReset(); deleteAnnouncement.mockReset(); });
afterEach(() => { server.resetHandlers(); resetAdminAnnouncementsMockState(); });
afterAll(() => server.close());

describe('AdminCommunicationNoticesAndAnnouncementsTable & MSW contract parity', () => {
  it('keeps sticky corner th at z-10 (never z-20), body sticky td unlayered, and hides edit/delete on platform notices', () => {
    const { container } = render(<AdminCommunicationNoticesAndAnnouncementsTable />);
    const cornerTh = container.querySelector('thead th');
    const bodyStickyTd = container.querySelector('tbody tr td');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyStickyTd?.className).not.toContain('z-10');

    expect(screen.getByText(/platformBadge/)).toBeTruthy();
    expect(screen.getByText(/managedByPlatform/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'announcements.admin_announcements_table.text_e8b9965bfd' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'announcements.admin_announcements_table.text_bec58ef798' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'announcements.admin_announcements_table.auto_8f947cbef2' }));
    expect(togglePin).toHaveBeenCalledWith('8670b182-57da-48b2-8047-9e599acda9a5');
  });

  it('filters by canonical branchId, returns 201 with RFC UUID + human branch names on POST, and rejects non-UUID :id with 400', async () => {
    const filteredRes = await fetch(`${base}?branchId=11111111-1111-4111-8111-111111111104`);
    expect(filteredRes.status).toBe(StatusCodes.OK);
    const filteredBody = await filteredRes.json() as { data: Array<{ gymIds: string[] }> };
    expect(filteredBody.data.length).toBeGreaterThan(0);
    expect(filteredBody.data.every((item) => item.gymIds.includes('11111111-1111-4111-8111-111111111104'))).toBe(true);

    const allRes = await fetch(`${base}?branchId=all`);
    const allBody = await allRes.json() as { meta: { total: number } };
    expect(allBody.meta.total).toBe(9);

    const payload = {
      title: 'Branch UUID Test',
      body: 'Verifies UUID branch mapping and 201 status.',
      priority: 'high',
      audience: ['members'],
      gymIds: ['11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111104'],
      publishedAt: '2026-12-20T09:00:00Z',
      expiresAt: '2026-12-25T09:00:00Z',
      isPinned: false,
    };
    const createRes = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    expect(createRes.status).toBe(StatusCodes.CREATED);
    const createBody = await createRes.json() as { data: { id: string; gymNames: string[] } };
    expect(createBody.data.id).toMatch(UUID_RE);
    expect(createBody.data.gymNames).toEqual(['Andheri East', 'Thane']);

    for (const req of [
      fetch(`${base}/not-a-uuid`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
      fetch(`${base}/not-a-uuid`, { method: 'DELETE' }),
      fetch(`${base}/not-a-uuid/pin`, { method: 'PATCH' }),
    ]) {
      const res = await req;
      expect(res.status).toBe(StatusCodes.BAD_REQUEST);
      const errBody = await res.json() as { errorCode: string };
      expect(errBody.errorCode).toBe('ANNOUNCEMENTS.ID.INVALID');
    }
  });
});
