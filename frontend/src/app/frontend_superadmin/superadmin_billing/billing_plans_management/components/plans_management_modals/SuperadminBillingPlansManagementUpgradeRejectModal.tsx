// RESPONSIBILITY: Accessible confirmation modal for rejecting a Superadmin SaaS plan upgrade request with a reason.
// DATA FLOW: UpgradeRequestsPanel -> UpgradeRejectModal -> onSubmit(note) -> rejectMutation.
'use client';

import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';

import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { UpgradeRequestItem } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management_upgrades.api';

interface SuperadminBillingPlansManagementUpgradeRejectModalProps {
  readonly target: UpgradeRequestItem;
  readonly reason: string;
  readonly error: string;
  readonly isPending: boolean;
  readonly onReasonChange: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (event: FormEvent) => void;
}

export default function SuperadminBillingPlansManagementUpgradeRejectModal({
  target,
  reason,
  error,
  isPending,
  onReasonChange,
  onClose,
  onSubmit,
}: SuperadminBillingPlansManagementUpgradeRejectModalProps) {
  const t = useTranslations('superadmin_billing_plans');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPending, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-reject-upgrade-title"
      data-testid="superadmin_billing_plans-upgrade-reject-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 id="superadmin-reject-upgrade-title" className="text-base font-bold text-text-primary">
            {t('upgrades.rejectModalTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label={t('actions.cancel')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4 p-5" noValidate>
          <p className="text-sm text-text-secondary">
            {t('upgrades.rejectModalDesc', { gymName: target.gymName, planName: target.requestedPlanName })}
          </p>
          <div>
            <label htmlFor="superadmin-reject-upgrade-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
              {t('upgrades.rejectReasonLabel')}
            </label>
            <textarea
              ref={textareaRef}
              id="superadmin-reject-upgrade-reason"
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              maxLength={500}
              rows={3}
              data-testid="superadmin_billing_plans-upgrade-reject-reason"
              placeholder={t('upgrades.rejectReasonPlaceholder')}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'superadmin-reject-upgrade-error' : undefined}
              className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {error && (
              <p
                id="superadmin-reject-upgrade-error"
                role="alert"
                data-testid="superadmin_billing_plans-upgrade-reject-error"
                className="mt-1.5 text-xs text-danger-text"
              >
                {error}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={isPending}
              aria-busy={isPending}
              data-testid="superadmin_billing_plans-upgrade-reject-confirm"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {isPending && (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              )}
              {t('upgrades.confirmReject')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
