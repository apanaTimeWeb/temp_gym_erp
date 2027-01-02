// RESPONSIBILITY: Displays tenant SaaS plan upgrade requests with atomic Approve & Reject-with-reason workflows.
// DATA FLOW: TanStack Query -> planUpgradesApi -> useConfirm / Reject modal -> invalidate plans & upgrade requests.
'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Loader2, RefreshCw, X, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import {
  planUpgradesApi,
  type UpgradeRequestFilterStatus,
  type UpgradeRequestItem,
} from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management_upgrades.api';
import { formatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/utils/SuperadminBillingPlansManagementFormatCurrency';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

const STATUS_FILTERS: readonly UpgradeRequestFilterStatus[] = ['PENDING', 'ALL', 'APPROVED', 'REJECTED'];

const STATUS_BADGE_CLASS: Record<UpgradeRequestItem['status'], string> = {
  PENDING: 'bg-warning-bg text-warning-text border-warning',
  APPROVED: 'bg-success-bg text-success-text border-success',
  REJECTED: 'bg-danger-bg text-danger-text border-danger',
  CANCELLED: 'bg-input text-text-secondary border-border',
};

export default function SuperadminBillingPlansManagementUpgradeRequestsPanel() {
  const t = useTranslations('superadmin_billing_plans');
  const locale = useLocale();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const [statusFilter, setStatusFilter] = useState<UpgradeRequestFilterStatus>('PENDING');
  const [rejectTarget, setRejectTarget] = useState<UpgradeRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const queryKey = ['superadmin', 'saas-billing', 'upgrade-requests', user?.id ?? 'anon', statusFilter] as const;

  const { data: requests = [], isPending, isError, refetch } = useQuery({
    queryKey,
    queryFn: async () => (await planUpgradesApi.listUpgradeRequests(statusFilter)).data ?? [],
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['superadmin', 'saas-billing', 'upgrade-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['superadmin_billing_plans'] });
  };

  const approveMutation = useMutation({
    mutationFn: (item: UpgradeRequestItem) =>
      planUpgradesApi.approveUpgradeRequest(item.id, undefined, crypto.randomUUID()),
    onSuccess: (res) => {
      toast.success(
        res.data?.invoiceNumber
          ? t('upgrades.approvedWithInvoice', { invoiceNumber: res.data.invoiceNumber })
          : res.message,
        { id: 'superadmin-upgrade-approve-ok' },
      );
      invalidateAll();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : t('errors.unexpected');
      toast.error(msg, { id: 'superadmin-upgrade-approve-err' });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      planUpgradesApi.rejectUpgradeRequest(id, note, crypto.randomUUID()),
    onSuccess: (res) => {
      toast.success(res.message, { id: 'superadmin-upgrade-reject-ok' });
      setRejectTarget(null);
      setRejectReason('');
      setRejectError('');
      invalidateAll();
    },
    onError: (err: unknown) => {
      setRejectError(err instanceof Error ? err.message : t('errors.unexpected'));
    },
  });

  const handleApprove = async (item: UpgradeRequestItem) => {
    const ok = await confirm({
      title: t('upgrades.confirmApproveTitle'),
      message: t('upgrades.confirmApproveMessage', { gymName: item.gymName, planName: item.requestedPlanName }),
      type: 'info',
      confirmText: t('upgrades.approve'),
      cancelText: t('common.cancel'),
    });
    if (!ok) return;
    approveMutation.mutate(item);
  };

  const handleRejectSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = rejectReason.trim();
    if (trimmed.length < 3) {
      setRejectError(t('upgrades.rejectReasonMin'));
      return;
    }
    if (!rejectTarget) return;
    setRejectError('');
    rejectMutation.mutate({ id: rejectTarget.id, note: trimmed });
  };

  return (
    <section
      className="rounded-2xl border border-border bg-card shadow-card overflow-hidden"
      aria-labelledby="superadmin-upgrade-requests-heading"
      data-testid="superadmin_billing_plans-upgrade-requests-section"
    >
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h2 id="superadmin-upgrade-requests-heading" className="text-section-title font-bold text-text-primary">
            {t('upgrades.title')}
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">{t('upgrades.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('upgrades.filterAria')}>
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                data-testid={`superadmin_billing_plans-upgrade-filter-${status}`}
                className={`min-h-11 rounded-xl border px-3.5 py-2 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                  active
                    ? 'border-primary bg-primary-subtle text-primary-text'
                    : 'border-border bg-input text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                {t(`upgrades.status.${status}`)}
              </button>
            );
          })}
        </div>
      </div>

      {isPending ? (
        <div className="space-y-3 p-6" role="status" aria-busy="true" aria-live="polite">
          {[1, 2].map((k) => (
            <div key={k} className="h-16 rounded-xl bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-6 text-center" role="alert">
          <p className="text-sm font-medium text-danger-text">{t('upgrades.loadFailed')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            {t('upgrades.retry')}
          </button>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-8 text-center text-sm text-text-secondary" data-testid="superadmin_billing_plans-upgrade-empty">
          {t('upgrades.empty')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 border-collapse text-start">
            <thead className="bg-floating text-xs uppercase tracking-wider text-text-secondary">
              <tr className="border-b border-border">
                <th className="px-4 py-3 text-start font-semibold">{t('upgrades.colGym')}</th>
                <th className="px-4 py-3 text-start font-semibold">{t('upgrades.colPlanChange')}</th>
                <th className="px-4 py-3 text-start font-semibold">{t('upgrades.colAmount')}</th>
                <th className="px-4 py-3 text-start font-semibold">{t('upgrades.colStatus')}</th>
                <th className="px-4 py-3 text-start font-semibold">{t('upgrades.colNote')}</th>
                <th className="px-4 py-3 text-end font-semibold">{t('upgrades.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {requests.map((item) => (
                <tr key={item.id} data-testid={`superadmin_billing_plans-upgrade-row-${item.id}`} className="hover:bg-surface-hover">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-text-primary">{item.gymName}</div>
                    <div className="text-xs text-text-secondary">{item.gymCode}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                      <span className="text-text-secondary">{item.currentPlanName ?? '—'}</span>
                      <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{item.requestedPlanName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums font-semibold text-text-primary">
                    {formatCurrency(item.requestedPlanPriceMinor, item.currency, locale)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-badge font-semibold ${STATUS_BADGE_CLASS[item.status]}`}>
                      {t(`upgrades.status.${item.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 max-w-60 truncate text-text-secondary" title={item.note ?? undefined}>
                    {item.note ?? '—'}
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    {item.status === 'PENDING' ? (
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleApprove(item)}
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                          data-testid={`superadmin_billing_plans-upgrade-approve-${item.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-on-success hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        >
                          <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                          {t('upgrades.approve')}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setRejectTarget(item); setRejectReason(''); setRejectError(''); }}
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                          data-testid={`superadmin_billing_plans-upgrade-reject-${item.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        >
                          <XCircle size={18} strokeWidth={2} aria-hidden="true" />
                          {t('upgrades.reject')}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-text-secondary">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectTarget && (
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
                onClick={() => setRejectTarget(null)}
                aria-label={t('common.cancel')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleRejectSubmit} className="space-y-4 p-5">
              <p className="text-sm text-text-secondary">
                {t('upgrades.rejectModalDesc', { gymName: rejectTarget.gymName, planName: rejectTarget.requestedPlanName })}
              </p>
              <div>
                <label htmlFor="superadmin-reject-upgrade-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
                  {t('upgrades.rejectReasonLabel')}
                </label>
                <textarea
                  id="superadmin-reject-upgrade-reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  maxLength={500}
                  rows={3}
                  data-testid="superadmin_billing_plans-upgrade-reject-reason"
                  placeholder={t('upgrades.rejectReasonPlaceholder')}
                  aria-invalid={Boolean(rejectError)}
                  className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {rejectError && (
                  <p role="alert" data-testid="superadmin_billing_plans-upgrade-reject-error" className="mt-1.5 text-xs text-danger-text">
                    {rejectError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={rejectMutation.isPending}
                  data-testid="superadmin_billing_plans-upgrade-reject-confirm"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  {rejectMutation.isPending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
                  {t('upgrades.confirmReject')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
