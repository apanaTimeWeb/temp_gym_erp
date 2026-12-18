import { renderHook } from '@testing-library/react';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';

import '@/app/frontend_manager/manager_staff_hr/staff_directory/tests/harness/bootstrap';
import * as moduleUnderTest from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryStaffForm';
import { ManagerStaffDirectoryProvider } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import type { ManagerStaffDirectoryContextValue } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';

describe('useManagerStaffPayrollAndAttendanceStaffForm co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerStaffPayrollAndAttendanceStaffForm).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const mockContext = {
      showModal: false,
      setShowModal: vi.fn(),
      editId: null,
      editData: null,
      saveStaff: vi.fn(),
      saving: false,
    } as unknown as ManagerStaffDirectoryContextValue;
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(ManagerStaffDirectoryProvider, { value: mockContext }, children);
    const { result } = renderHook(() => moduleUnderTest.useManagerStaffPayrollAndAttendanceStaffForm(), { wrapper });
    expect(result.current).toBeDefined();
  });
});
