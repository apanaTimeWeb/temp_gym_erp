// RESPONSIBILITY: Regression tests for document.body-portaled searchable dropdown clamping, z-40 layering, keyboard navigation, and focus restoration.
// DATA FLOW: Test props -> AdminNavigationLayoutSearchableDropdown -> portal DOM & focus assertions.

import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_en.json';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/searchable_dropdown/AdminBillingPlansCatalogSearchableDropdown';

const OPTIONS = [
  { value: 'Bronze', label: 'Bronze' },
  { value: 'Silver', label: 'Silver' },
  { value: 'Gold', label: 'Gold' },
];

describe('AdminBillingPlansCatalogSearchableDropdown portal & keyboard', () => {
  it('portals listbox to document.body at z-40, supports Home/End/Enter, and restores trigger focus', () => {
    const onChange = vi.fn();
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminNavigationLayoutSearchableDropdown
          options={OPTIONS}
          value="Bronze"
          onChange={onChange}
          ariaLabel="Plan tier"
          testId="plan-tier-dd"
        />
      </NextIntlClientProvider>,
    );

    const trigger = screen.getByTestId('plan-tier-dd');
    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox', { name: 'Plan tier' });
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);
    expect(listbox.parentElement?.className).toContain('z-40');

    const combobox = screen.getByRole('combobox', { name: 'Plan tier' });
    fireEvent.keyDown(combobox, { key: 'End' });
    expect(combobox.getAttribute('aria-activedescendant')).toContain('-option-2');
    fireEvent.keyDown(combobox, { key: 'Home' });
    expect(combobox.getAttribute('aria-activedescendant')).toContain('-option-0');
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    fireEvent.keyDown(combobox, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('Silver');
    expect(document.activeElement).toBe(trigger);
  });
});
