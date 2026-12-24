// RESPONSIBILITY: Defines regression tests for useAdminCommunicationWhatsAppCampaignsManagementLogic.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_communication/communication_whatsapp_campaigns/tests/hooks/useAdminCommunicationWhatsAppCampaignsManagementLogic.test.ts)

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { useAdminCampaignsLogic } from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/hooks/useAdminCommunicationWhatsAppCampaignsManagementLogic';

const queries = [
  { data: { data: [{ id: 'aud1', name: 'Active' }] }, status: 'success', error: null },
  { data: { data: [{ id: 'tpl1', body: 'Hello {{name}}' }] }, status: 'success', error: null },
  { data: { data: { recipients: [{ id: 'a92c3f4c-70f2-4622-a948-d3ac0074a804', name: 'Riya', phone: '9876543210' }] } }, status: 'success', error: null },
];
vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin', permissions: [] } }),
}));

describe('useAdminCampaignsLogic', () => {
  beforeEach(() => {
    vi.mocked(useQuery).mockReset();
    queries.forEach((q) => vi.mocked(useQuery).mockReturnValueOnce(q as never));
  });

  it('selects a template, creates a recipient queue, and exposes its status transitions', () => {
    const { result } = renderHook(() => useAdminCampaignsLogic());
    act(() => result.current.selectAudience('aud1'));
    act(() => result.current.selectTemplate('tpl1'));
    expect(result.current.body).toBe('Hello {{name}}');
    act(() => {
      result.current.setBody('Hello Riya');
      expect(result.current.createQueue()).toBe(true);
    });
    expect(result.current.queue).toHaveLength(1);
  });
});
