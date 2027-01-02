// RESPONSIBILITY: Renders Unfreeze, Cancel, and Branch Transfer forms for Manager membership lifecycle (Rules 15B, 16, 36, 79).
'use client';

import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { ArrowRightLeft, PlayCircle, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerMembershipLifecycleMembershipMutations } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipMutations';
import {
  showManagerMembershipLifecycleErrorToast,
  showManagerMembershipLifecycleSuccessToast,
} from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleErrorToast';
import { createManagerMembershipLifecycleIdempotencyKey } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleIdempotency';
import type { ManagerMembershipLifecycleMembershipOverview } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_membership.types';

interface ManagerMembershipLifecycleActionsPanelProps {
  readonly overview: ManagerMembershipLifecycleMembershipOverview | null;
}

/** Provides atomic Unfreeze (+expiry extend), Cancel, and Branch Transfer controls under the Lifecycle tab. */
export default function ManagerMembershipLifecycleActionsPanel({
  overview,
}: ManagerMembershipLifecycleActionsPanelProps) {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const { confirm } = useConfirm();
  const { unfreezeMutation, cancelMutation, transferMutation } = useManagerMembershipLifecycleMembershipMutations();

  const [unfreezeMemberId, setUnfreezeMemberId] = useState('');
  const [unfreezeDate, setUnfreezeDate] = useState('');
  const [unfreezeError, setUnfreezeError] = useState<string | null>(null);
  const unfreezeKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const [cancelMemberId, setCancelMemberId] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const cancelKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const [transferMemberId, setTransferMemberId] = useState('');
  const [targetBranchId, setTargetBranchId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);
  const transferKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const frozenOptions = useMemo(
    () => (overview?.memberOptions ?? [])
      .filter((m) => m.status !== 'BLACKLISTED' && (m.status === 'FROZEN' || m.subscriptionStatus === 'FROZEN'))
      .map((m) => ({ value: m.id, label: `${m.name} (${m.phone})` })),
    [overview],
  );
  const selectedFrozenMember = useMemo(
    () => (overview?.memberOptions ?? []).find((m) => m.id === unfreezeMemberId) ?? null,
    [overview, unfreezeMemberId],
  );
  const cancellableOptions = useMemo(
    () => (overview?.memberOptions ?? [])
      .filter((m) => m.subscriptionStatus === 'ACTIVE' || m.subscriptionStatus === 'FROZEN' || m.subscriptionStatus === 'PENDING' || m.status === 'ACTIVE' || m.status === 'FROZEN')
      .map((m) => ({ value: m.id, label: `${m.name} (${m.phone})` })),
    [overview],
  );
  const transferableOptions = useMemo(
    () => (overview?.memberOptions ?? [])
      .filter((m) => m.status !== 'BLACKLISTED')
      .map((m) => ({ value: m.id, label: `${m.name} (${m.phone})` })),
    [overview],
  );
  const branchOptions = useMemo(
    () => (overview?.transferBranchOptions ?? []).map((b) => ({ value: b.id, label: b.name })),
    [overview],
  );

  const handleUnfreeze = async (e: FormEvent) => {
    e.preventDefault();
    if (!unfreezeMemberId) { setUnfreezeError(t('VALIDATION_MEMBER_REQUIRED')); return; }
    if (unfreezeDate && selectedFrozenMember?.freezeFrom && unfreezeDate < selectedFrozenMember.freezeFrom) {
      setUnfreezeError(t('VALIDATION_UNFREEZE_BEFORE_FREEZE'));
      document.getElementById('manager-unfreeze-date')?.focus();
      return;
    }
    setUnfreezeError(null);
    const ok = await confirm({ title: t('CONFIRM_UNFREEZE_TITLE'), message: t('CONFIRM_UNFREEZE_MESSAGE'), confirmText: t('CONFIRM_UNFREEZE_ACTION'), type: 'info' });
    if (!ok) return;
    const payload = { memberId: unfreezeMemberId, ...(unfreezeDate ? { unfreezeDate } : {}) };
    const fp = JSON.stringify(payload);
    if (unfreezeKeyRef.current?.fp !== fp) unfreezeKeyRef.current = { fp, key: createManagerMembershipLifecycleIdempotencyKey() };
    try {
      const res = await unfreezeMutation.mutateAsync({ payload, idempotencyKey: unfreezeKeyRef.current.key });
      setUnfreezeMemberId(''); setUnfreezeDate(''); unfreezeKeyRef.current = null;
      showManagerMembershipLifecycleSuccessToast(res.message, 'manager-plans-unfreeze-success');
    } catch (error) {
      showManagerMembershipLifecycleErrorToast(error, 'manager-plans-unfreeze-error', t('TEXT_GENERIC_ERROR'));
    }
  };

  const handleCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelMemberId) { setCancelError(t('VALIDATION_MEMBER_REQUIRED')); return; }
    if (cancelReason.trim().length < 3) { setCancelError(t('VALIDATION_REASON_MIN')); return; }
    setCancelError(null);
    const ok = await confirm({ title: t('CONFIRM_CANCEL_TITLE'), message: t('CONFIRM_CANCEL_MESSAGE'), confirmText: t('CONFIRM_CANCEL_ACTION'), type: 'danger' });
    if (!ok) return;
    const payload = { memberId: cancelMemberId, reason: cancelReason.trim() };
    const fp = JSON.stringify(payload);
    if (cancelKeyRef.current?.fp !== fp) cancelKeyRef.current = { fp, key: createManagerMembershipLifecycleIdempotencyKey() };
    try {
      const res = await cancelMutation.mutateAsync({ payload, idempotencyKey: cancelKeyRef.current.key });
      setCancelMemberId(''); setCancelReason(''); cancelKeyRef.current = null;
      showManagerMembershipLifecycleSuccessToast(res.message, 'manager-plans-cancel-success');
    } catch (error) {
      showManagerMembershipLifecycleErrorToast(error, 'manager-plans-cancel-error', t('TEXT_GENERIC_ERROR'));
    }
  };

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    if (!transferMemberId) { setTransferError(t('VALIDATION_MEMBER_REQUIRED')); return; }
    if (!targetBranchId) { setTransferError(t('VALIDATION_BRANCH_REQUIRED')); return; }
    setTransferError(null);
    const ok = await confirm({ title: t('CONFIRM_TRANSFER_TITLE'), message: t('CONFIRM_TRANSFER_MESSAGE'), confirmText: t('CONFIRM_TRANSFER_ACTION'), type: 'warning' });
    if (!ok) return;
    const payload = { memberId: transferMemberId, targetBranchId, ...(transferReason.trim() ? { reason: transferReason.trim() } : {}) };
    const fp = JSON.stringify(payload);
    if (transferKeyRef.current?.fp !== fp) transferKeyRef.current = { fp, key: createManagerMembershipLifecycleIdempotencyKey() };
    try {
      const res = await transferMutation.mutateAsync({ payload, idempotencyKey: transferKeyRef.current.key });
      setTransferMemberId(''); setTargetBranchId(''); setTransferReason(''); transferKeyRef.current = null;
      showManagerMembershipLifecycleSuccessToast(res.message, 'manager-plans-transfer-success');
    } catch (error) {
      showManagerMembershipLifecycleErrorToast(error, 'manager-plans-transfer-error', t('TEXT_GENERIC_ERROR'));
    }
  };

  const inputClass = 'w-full min-h-11 bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-5">
      <form noValidate onSubmit={(e) => { void handleUnfreeze(e); }} data-testid="manager_plans-unfreeze-form" className="bg-card border border-border rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <PlayCircle size={18} strokeWidth={2} aria-hidden="true" className="text-success-text" />
          <h3 className="text-section-title font-bold text-text-primary">{t('COPY_UNFREEZE_MEMBERSHIP')}</h3>
        </div>
        {unfreezeError && <p id="manager-unfreeze-error" role="alert" className="text-xs font-medium text-danger-text">{unfreezeError}</p>}
        <ManagerSearchableDropdown ariaLabel={t('COPY_SELECT_FROZEN_MEMBER')} dataTestId="manager_plans-unfreeze-member" options={frozenOptions} value={unfreezeMemberId} onChange={(v) => { setUnfreezeMemberId(String(v)); if (unfreezeError) setUnfreezeError(null); }} placeholder={t('COPY_SELECT_FROZEN_MEMBER')} />
        <div>
          <label htmlFor="manager-unfreeze-date" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_UNFREEZE_DATE_OPTIONAL')}</label>
          <input id="manager-unfreeze-date" data-testid="manager_plans-unfreeze-date" type="date" min={selectedFrozenMember?.freezeFrom ?? undefined} aria-invalid={Boolean(unfreezeError)} aria-describedby={unfreezeError ? 'manager-unfreeze-error' : undefined} value={unfreezeDate} onChange={(e) => { setUnfreezeDate(e.target.value); if (unfreezeError) setUnfreezeError(null); }} className={inputClass} />
        </div>
        <button type="submit" disabled={unfreezeMutation.isPending} data-testid="manager_plans-unfreeze-submit" className="min-h-11 w-full rounded-xl bg-success text-on-success font-semibold text-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          {unfreezeMutation.isPending ? t('COPY_UNFREEZING') : t('CONFIRM_UNFREEZE_ACTION')}
        </button>
      </form>

      <form noValidate onSubmit={(e) => { void handleCancel(e); }} data-testid="manager_plans-cancel-form" className="bg-card border border-border rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <XCircle size={18} strokeWidth={2} aria-hidden="true" className="text-danger-text" />
          <h3 className="text-section-title font-bold text-text-primary">{t('COPY_CANCEL_MEMBERSHIP')}</h3>
        </div>
        {cancelError && <p id="manager-cancel-error" role="alert" className="text-xs font-medium text-danger-text">{cancelError}</p>}
        <ManagerSearchableDropdown ariaLabel={t('COPY_SELECT_CANCEL_MEMBER')} dataTestId="manager_plans-cancel-member" options={cancellableOptions} value={cancelMemberId} onChange={(v) => { setCancelMemberId(String(v)); if (cancelError) setCancelError(null); }} placeholder={t('COPY_SELECT_CANCEL_MEMBER')} />
        <div>
          <label htmlFor="manager-cancel-reason" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_CANCEL_REASON')}</label>
          <input id="manager-cancel-reason" data-testid="manager_plans-cancel-reason" type="text" maxLength={300} aria-invalid={Boolean(cancelError)} aria-describedby={cancelError ? 'manager-cancel-error' : undefined} value={cancelReason} onChange={(e) => { setCancelReason(e.target.value); if (cancelError) setCancelError(null); }} placeholder={t('COPY_CANCEL_REASON_PLACEHOLDER')} className={inputClass} />
        </div>
        <button type="submit" disabled={cancelMutation.isPending} data-testid="manager_plans-cancel-submit" className="min-h-11 w-full rounded-xl bg-danger text-on-danger font-semibold text-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          {cancelMutation.isPending ? t('COPY_CANCELLING') : t('CONFIRM_CANCEL_ACTION')}
        </button>
      </form>

      <form noValidate onSubmit={(e) => { void handleTransfer(e); }} data-testid="manager_plans-transfer-form" className="bg-card border border-border rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={18} strokeWidth={2} aria-hidden="true" className="text-primary-text" />
          <h3 className="text-section-title font-bold text-text-primary">{t('COPY_BRANCH_TRANSFER')}</h3>
        </div>
        {transferError && <p role="alert" className="text-xs font-medium text-danger-text">{transferError}</p>}
        <ManagerSearchableDropdown ariaLabel={t('COPY_SELECT_MEMBER_1')} dataTestId="manager_plans-transfer-member" options={transferableOptions} value={transferMemberId} onChange={(v) => { setTransferMemberId(String(v)); if (transferError) setTransferError(null); }} placeholder={t('COPY_SELECT_MEMBER_2')} />
        {branchOptions.length === 0 ? (
          <p className="text-xs text-text-secondary rounded-lg bg-input p-3 border border-border">{t('COPY_NO_TARGET_BRANCHES')}</p>
        ) : (
          <ManagerSearchableDropdown ariaLabel={t('COPY_SELECT_TARGET_BRANCH')} dataTestId="manager_plans-transfer-branch" options={branchOptions} value={targetBranchId} onChange={(v) => { setTargetBranchId(String(v)); if (transferError) setTransferError(null); }} placeholder={t('COPY_SELECT_TARGET_BRANCH')} />
        )}
        <div>
          <label htmlFor="manager-transfer-reason" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_TRANSFER_REASON_OPTIONAL')}</label>
          <input id="manager-transfer-reason" data-testid="manager_plans-transfer-reason" type="text" maxLength={300} value={transferReason} onChange={(e) => setTransferReason(e.target.value)} className={inputClass} />
        </div>
        <button type="submit" disabled={transferMutation.isPending || branchOptions.length === 0} data-testid="manager_plans-transfer-submit" className="min-h-11 w-full rounded-xl bg-primary text-on-primary font-semibold text-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          {transferMutation.isPending ? t('COPY_TRANSFERRING') : t('CONFIRM_TRANSFER_ACTION')}
        </button>
      </form>
    </div>
  );
}
