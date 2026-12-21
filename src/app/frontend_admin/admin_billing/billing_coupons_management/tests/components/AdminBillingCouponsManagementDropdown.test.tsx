// RESPONSIBILITY: Regression tests for document.body-portaled searchable dropdown clamping, z-40 layering, keyboard navigation, and focus restoration.
// DATA FLOW: Test props -> AdminNavigationLayoutSearchableDropdown -> portal DOM & focus assertions.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_en.json';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/searchable_dropdown/AdminBillingCouponsManagementSearchableDropdown';

const OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'expired', label: 'Expired' },
];

describe('AdminBillingCouponsManagementSearchableDropdown portal & keyboard', () => {
  it('portals listbox to document.body at z-40, supports Home/End/Enter, and restores trigger focus', () => {
    const onChange = vi.fn();
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminNavigationLayoutSearchableDropdown
          options={OPTIONS}
          value="all"
          onChange={onChange}
          ariaLabel="Status filter"
          testId="coupon-status-dd"
        />
      </NextIntlClientProvider>,
    );

    const trigger = screen.getByTestId('coupon-status-dd');
    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox', { name: 'Status filter' });
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);
    expect(listbox.parentElement?.className).toContain('z-40');

    const combobox = screen.getByRole('combobox', { name: 'Status filter' });
    fireEvent.keyDown(combobox, { key: 'End' });
    expect(combobox.getAttribute('aria-activedescendant')).toContain('-option-3');
    fireEvent.keyDown(combobox, { key: 'Home' });
    expect(combobox.getAttribute('aria-activedescendant')).toContain('-option-0');
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    fireEvent.keyDown(combobox, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('active');
    expect(document.activeElement).toBe(trigger);
  });
});
