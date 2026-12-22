// RESPONSIBILITY: Regression checks for the memberships leaf portaled combobox.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_sales/sales_memberships/components/searchable_dropdown/AdminSalesMembershipsSearchableDropdown';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const options = Array.from({ length: 15 }, (_, index) => ({ value: String(index), label: `Option ${index}` }));

describe('sales memberships leaf combobox', () => {
  it('supports Home/End keyboard navigation and restores focus on Enter selection', () => {
    const onChange = vi.fn();
    render(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={onChange} placeholder="Range" testId="range-dd" />);
    const trigger = screen.getByTestId('range-dd');
    fireEvent.click(trigger);
    const input = screen.getByTestId('range-dd-search');
    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', expect.stringContaining('option-14'));
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', expect.stringContaining('option-0'));
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('0');
    expect(trigger).toHaveFocus();
  });

  it('portals to document.body at fixed z-40 without animate-in and respects inside/outside clicks', () => {
    const { container } = render(<AdminNavigationLayoutSearchableDropdown options={options} value="3" onChange={vi.fn()} placeholder="Range" testId="range-dd" />);
    fireEvent.click(screen.getByTestId('range-dd'));
    const popover = screen.getByRole('listbox').parentElement;
    expect(popover).not.toBeNull();
    expect(container.contains(popover)).toBe(false);
    expect(document.body.contains(popover)).toBe(true);
    expect(popover?.className).toContain('fixed');
    expect(popover?.className).toContain('z-40');
    expect(popover?.className).not.toContain('animate-in');
    fireEvent.mouseDown(screen.getByTestId('range-dd-search'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
