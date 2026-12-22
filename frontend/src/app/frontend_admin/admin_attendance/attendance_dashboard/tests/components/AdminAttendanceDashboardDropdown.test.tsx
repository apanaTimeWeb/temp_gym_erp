// RESPONSIBILITY: Tests searchable dropdown keyboard navigation, End/Enter selection, focus restoration, and disabled closure.
// DATA FLOW: test setup → AdminAttendanceDashboardSearchableDropdown → assertions.

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/searchable_dropdown/AdminAttendanceDashboardSearchableDropdown';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

const options = [
  { label: 'Alpha', value: 'a' },
  { label: 'Beta', value: 'b' },
  { label: 'Charlie', value: 'c' },
];

describe('AdminAttendanceDashboardSearchableDropdown keyboard', () => {
  it('supports End, Enter and returns focus to the trigger', () => {
    const onChange = vi.fn();
    render(<AdminNavigationLayoutSearchableDropdown options={options} value="a" onChange={onChange} ariaLabel="Branch" />);
    const trigger = screen.getByRole('button', { name: 'Branch' });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'End' });
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('c');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('mounts floating menu in a document.body portal at z-40 and closes when disabled', () => {
    const { container, rerender } = render(
      <AdminNavigationLayoutSearchableDropdown options={options} value="a" onChange={() => {}} ariaLabel="Branch" />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Branch' }));
    const listbox = screen.getByRole('listbox');
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);
    expect(listbox.parentElement?.className).toContain('z-40');
    rerender(
      <AdminNavigationLayoutSearchableDropdown options={options} value="a" onChange={() => {}} ariaLabel="Branch" disabled />,
    );
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
