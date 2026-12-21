// RESPONSIBILITY: Regression checks for the leaf-local combobox's keyboard, focus and disabled semantics.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_sales/sales_membership_report/components/searchable_dropdown/AdminSalesMembershipReportSearchableDropdown';
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const options = Array.from({ length: 15 }, (_, index) => ({ value: String(index), label: `Location ${index}` }));
describe('sales membership-report leaf combobox', () => {
  it('supports Home/End and returns focus to the trigger on Enter selection', () => {
    const onChange = vi.fn();
    render(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={onChange} placeholder="Branch" testId="overview-branch" />);
    const trigger = screen.getByTestId('overview-branch');
    fireEvent.click(trigger);
    const input = screen.getByTestId('overview-branch-search');
    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', expect.stringContaining('option-14'));
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', expect.stringContaining('option-0'));
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('0');
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
  it('closes its listbox when the trigger becomes disabled', () => {
    const onChange = vi.fn();
    const view = render(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={onChange} placeholder="Branch" testId="overview-branch" />);
    fireEvent.click(screen.getByTestId('overview-branch'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    view.rerender(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={onChange} placeholder="Branch" testId="overview-branch" disabled />);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByTestId('overview-branch')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('overview-branch')).not.toHaveAttribute('aria-controls');
  });
  it('portals the popover to document.body at fixed z-40 without dead animate-in classes and handles outside clicks', () => {
    const onChange = vi.fn();
    const { container } = render(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={onChange} placeholder="Branch" testId="overview-branch" />);
    fireEvent.click(screen.getByTestId('overview-branch'));
    const listbox = screen.getByRole('listbox');
    const popover = listbox.parentElement;
    expect(popover).not.toBeNull();
    expect(container.contains(popover)).toBe(false);
    expect(document.body.contains(popover)).toBe(true);
    expect(popover?.className).toContain('fixed');
    expect(popover?.className).toContain('z-40');
    expect(popover?.className).not.toContain('animate-in');
    fireEvent.mouseDown(screen.getByTestId('overview-branch-search'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
