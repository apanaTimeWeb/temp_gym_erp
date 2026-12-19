import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import SuperadminAffiliatesManagementHeader from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_header/SuperadminAffiliatesManagementHeader';
import {
  SUPERADMIN_AFFILIATE_ALL_FILTER,
  SUPERADMIN_AFFILIATE_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import SuperadminAffiliatesManagementHarness from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/tests/harness/SuperadminAffiliatesManagementHarness';

describe('SuperadminAffiliatesManagementHeader', () => {
  it('triggers filter changes, Add Affiliate modal trigger, and clears active filters', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onStatusFilterChange = vi.fn();
    const onAddClick = vi.fn();
    const onStartDateChange = vi.fn();
    const onEndDateChange = vi.fn();

    render(
      <SuperadminAffiliatesManagementHarness>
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
        />
      </SuperadminAffiliatesManagementHarness>,
    );

    expect(screen.getByRole('heading', { name: 'Affiliate Partners' })).toBeInTheDocument();

    await user.click(screen.getByTestId('superadmin_affiliates-superadmin-affiliates-header-affiliates-header-add-1'));
    expect(onAddClick).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onSearchChange).toHaveBeenCalledWith('');

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(onStatusFilterChange).toHaveBeenCalledWith(SUPERADMIN_AFFILIATE_ALL_FILTER);
    expect(onStartDateChange).toHaveBeenCalledWith('');
    expect(onEndDateChange).toHaveBeenCalledWith('');
  });

  it('renders localized Hindi heading and actions', () => {
    render(
      <SuperadminAffiliatesManagementHarness locale="hi">
        <SuperadminAffiliatesManagementHeader
          searchQuery=""
          onSearchChange={vi.fn()}
          statusFilter={SUPERADMIN_AFFILIATE_ALL_FILTER}
          onStatusFilterChange={vi.fn()}
          onAddClick={vi.fn()}
          startDate=""
          onStartDateChange={vi.fn()}
          endDate=""
          onEndDateChange={vi.fn()}
        />
      </SuperadminAffiliatesManagementHarness>,
    );

    expect(screen.getByRole('heading', { name: 'एफिलिएट साझेदार' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'एफिलिएट जोड़ें' })).toBeInTheDocument();
  });
});
