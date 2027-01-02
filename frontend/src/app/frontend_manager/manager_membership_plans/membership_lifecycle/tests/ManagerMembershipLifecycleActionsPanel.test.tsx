// RESPONSIBILITY: Regression tests for ManagerMembershipLifecycleActionsPanel (BLACKLISTED exclusion & backdated unfreeze guard).
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ManagerMembershipLifecycleActionsPanel from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleActionsPanel';
import type { ManagerMembershipLifecycleMembershipOverview } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_membership.types';

const unfreezeMutateAsync = vi.fn();
const cancelMutateAsync = vi.fn();
const transferMutateAsync = vi.fn();
const confirmMock = vi.fn().mockResolvedValue(true);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/ui/manager_confirm_provider/ManagerConfirmProvider', () => ({
  useConfirm: () => ({ confirm: confirmMock }),
}));
vi.mock('@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown', () => ({
  default: ({
    dataTestId,
    options,
    value,
    onChange,
  }: {
    dataTestId?: string;
    options: Array<{ value: string; label: string }>;
    value: string;
    onChange: (v: string) => void;
  }) => (
    <select data-testid={dataTestId} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">--</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  ),
}));
vi.mock('@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipMutations', () => ({
  useManagerMembershipLifecycleMembershipMutations: () => ({
    unfreezeMutation: { mutateAsync: unfreezeMutateAsync, isPending: false },
    cancelMutation: { mutateAsync: cancelMutateAsync, isPending: false },
    transferMutation: { mutateAsync: transferMutateAsync, isPending: false },
  }),
}));

const overview: ManagerMembershipLifecycleMembershipOverview = {
  memberOptions: [
    {
      id: 'm-blacklisted',
      name: 'Blocked Member',
      phone: '9000000001',
      status: 'BLACKLISTED',
      subscriptionStatus: 'FROZEN',
      planId: 'p-1',
      planName: 'Gold',
      expiryDate: '2027-06-01',
      freezeFrom: '2027-01-10',
      freezeUntil: '2027-01-20',
    },
    {
      id: 'm-frozen',
      name: 'Valid Frozen',
      phone: '9000000002',
      status: 'FROZEN',
      subscriptionStatus: 'FROZEN',
      planId: 'p-1',
      planName: 'Gold',
      expiryDate: '2027-06-01',
      freezeFrom: '2027-01-10',
      freezeUntil: '2027-01-20',
    },
  ],
  renewalCandidates: [],
  transferBranchOptions: [{ id: 'b-2', name: 'North Branch' }],
};

describe('ManagerMembershipLifecycleActionsPanel', () => {
  beforeEach(() => {
    unfreezeMutateAsync.mockReset();
    cancelMutateAsync.mockReset();
    transferMutateAsync.mockReset();
    confirmMock.mockReset().mockResolvedValue(true);
  });

  it('excludes BLACKLISTED members from unfreeze options and blocks unfreezeDate earlier than freezeFrom', async () => {
    render(<ManagerMembershipLifecycleActionsPanel overview={overview} />);

    const unfreezeSelect = screen.getByTestId('manager_plans-unfreeze-member');
    const optionValues = Array.from(unfreezeSelect.querySelectorAll('option')).map((o) => o.getAttribute('value'));
    expect(optionValues).toContain('m-frozen');
    expect(optionValues).not.toContain('m-blacklisted');

    fireEvent.change(unfreezeSelect, { target: { value: 'm-frozen' } });
    const dateInput = screen.getByTestId('manager_plans-unfreeze-date');
    expect(dateInput).toHaveAttribute('min', '2027-01-10');

    fireEvent.change(dateInput, { target: { value: '2027-01-05' } });
    fireEvent.submit(screen.getByTestId('manager_plans-unfreeze-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent('VALIDATION_UNFREEZE_BEFORE_FREEZE');
    expect(confirmMock).not.toHaveBeenCalled();
    expect(unfreezeMutateAsync).not.toHaveBeenCalled();
  });
});
