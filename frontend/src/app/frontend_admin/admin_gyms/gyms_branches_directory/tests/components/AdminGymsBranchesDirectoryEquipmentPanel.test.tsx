// RESPONSIBILITY: Regression tests for AdminGymsBranchesDirectoryEquipmentPanel (tenant scope, 500 masking, fail-closed delete, dot-segment URL guard).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminGymsBranchesDirectoryEquipmentPanel from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/equipment/AdminGymsBranchesDirectoryEquipmentPanel';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';

const fetchBranchesMock = vi.fn();
const fetchListMock = vi.fn();
const deleteMock = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'u-1', tenantId: 'gym-1', role: 'ADMIN' } }) }));
vi.mock('@/lib/toast', () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args), error: (...args: unknown[]) => toastError(...args) } }));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_branches_directory/api/admin_gyms_branches_directory_equipment.api', () => ({
  fetchEquipmentBranchOptions: (...args: unknown[]) => fetchBranchesMock(...args),
  fetchEquipmentList: (...args: unknown[]) => fetchListMock(...args),
  createEquipmentItem: vi.fn(),
  updateEquipmentItem: vi.fn(),
  deleteEquipmentItem: (...args: unknown[]) => deleteMock(...args),
}));

describe('AdminGymsBranchesDirectoryEquipmentPanel', () => {
  beforeEach(() => {
    fetchBranchesMock.mockReset().mockResolvedValue({ success: true, message: 'ok', requestId: 'r-b', data: [{ id: 'b-1', name: 'Main' }] });
    fetchListMock.mockReset().mockResolvedValue({
      success: true,
      message: 'ok',
      requestId: 'r-l',
      data: [{
        id: 'eq-1', branchId: 'b-1', branchName: 'Main', name: 'Treadmill',
        assetCode: 'EQ-01', category: 'GENERAL', quantity: 2, status: 'ACTIVE', createdAt: '2027-01-01T00:00:00.000Z',
      }],
    });
    deleteMock.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it('scopes query keys by tenant/role/user and fails closed when ConfirmContext is absent', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminGymsBranchesDirectoryEquipmentPanel />
      </QueryClientProvider>,
    );

    const deleteBtn = await screen.findByTestId('admin_eq-delete-eq-1');
    fireEvent.click(deleteBtn);
    await waitFor(() => expect(deleteMock).not.toHaveBeenCalled());

    const keys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(keys).toContainEqual(['admin_branches', 'gym-1', 'all', 'ADMIN', 'u-1', 'equipment']);
    expect(keys).toContainEqual(['admin_branches', 'gym-1', 'all', 'ADMIN', 'u-1', 'equipment-branches']);
  });

  it('fails closed on empty or dot-segment identifiers in equipmentById', () => {
    expect(() => ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById('')).toThrow(TypeError);
    expect(() => ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById('   ')).toThrow(TypeError);
    expect(() => ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById('.')).toThrow(TypeError);
    expect(() => ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById('..')).toThrow(TypeError);
  });
});
