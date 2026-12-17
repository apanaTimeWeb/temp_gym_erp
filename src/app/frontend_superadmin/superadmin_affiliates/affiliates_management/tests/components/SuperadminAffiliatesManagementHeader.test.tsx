import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import SuperadminAffiliatesManagementHeader from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_header/SuperadminAffiliatesManagementHeader';
import {
  SUPERADMIN_AFFILIATE_ALL_FILTER,
  SUPERADMIN_AFFILIATE_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('SuperadminAffiliatesManagementHeader', () => {
  it('triggers filter changes, Add Affiliate modal trigger, and clears active filters', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onStatusFilterChange = vi.fn();
    const onAddClick = vi.fn();
    const onStartDateChange = vi.fn();
    const onEndDateChange = vi.fn();

    render(
      <SuperadminAffiliatesManagementHeader
        searchQuery="fit"
        onSearchChange={onSearchChange}
        statusFilter={SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE}
        onStatusFilterChange={onStatusFilterChange}
        onAddClick={onAddClick}
        startDate="2026-01-01"
        onStartDateChange={onStartDateChange}
        endDate="2026-02-01"
        onEndDateChange={onEndDateChange}
      />,
    );

    await user.click(screen.getByTestId('superadmin_affiliates-superadmin-affiliates-header-affiliates-header-add-1'));
    expect(onAddClick).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'ui.clear_search' }));
    expect(onSearchChange).toHaveBeenCalledWith('');

    await user.click(screen.getByRole('button', { name: 'ui.clear_all' }));
    expect(onStatusFilterChange).toHaveBeenCalledWith(SUPERADMIN_AFFILIATE_ALL_FILTER);
    expect(onStartDateChange).toHaveBeenCalledWith('');
    expect(onEndDateChange).toHaveBeenCalledWith('');
  });
});
