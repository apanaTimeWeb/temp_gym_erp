// RESPONSIBILITY: Displays tenant SaaS plan upgrade requests with atomic Approve & Reject-with-reason workflows.
// DATA FLOW: TanStack Query -> planUpgradesApi -> useConfirm / Reject modal -> scoped invalidate plans & upgrade requests.
'use client';

import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { SUPERADMIN_BILLING_PLANS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.query_keys';
import {
  planUpgradesApi,
  type UpgradeRequestFilterStatus,
  type UpgradeRequestItem,
} from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management_upgrades.api';
import SuperadminBillingPlansManagementUpgradeRejectModal from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_modals/SuperadminBillingPlansManagementUpgradeRejectModal';
import { resolveSuperadminBillingPlansManagementFeedback } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/utils/SuperadminBillingPlansManagementFeedback';
import {
  createSuperadminBillingPlansFormApiError,
  createSuperadminBillingPlansIdempotencyKey,
} from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/utils/SuperadminBillingPlansManagementFormApiErrors';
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
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? 'global', userId: user?.id ?? 'anonymous' }),
    [user?.tenantId, user?.id],
  );
  const [statusFilter, setStatusFilter] = useState<UpgradeRequestFilterStatus>('PENDING');
  const [rejectTarget, setRejectTarget] = useState<UpgradeRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const approveKeyRef = useRef<Map<string, string>>(new Map());
  const rejectKeyRef = useRef<Map<string, string>>(new Map());

  const { data: requests = [], isPending, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_BILLING_PLANS_QUERY_KEYS.scopedUpgradeRequests(scope, statusFilter),
    queryFn: async () => {
      const res = await planUpgradesApi.listUpgradeRequests(statusFilter);
      if (!res.success) {
        throw createSuperadminBillingPlansFormApiError(res, t('upgrades.loadFailed'));
      }
      return res.data ?? [];
    },
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_PLANS_QUERY_KEYS.scoped(scope) });
  };

  const getOrCreateKey = (map: Map<string, string>, mapKey: string): string => {
    let existing = map.get(mapKey);
    if (!existing) {
      existing = createSuperadminBillingPlansIdempotencyKey();
      map.set(mapKey, existing);
    }
    return existing;
  };

  const approveMutation = useMutation({
    mutationFn: async (item: UpgradeRequestItem) => {
      const key = getOrCreateKey(approveKeyRef.current, item.id);
      const res = await planUpgradesApi.approveUpgradeRequest(item.id, undefined, key);
      if (!res.success) {
        throw createSuperadminBillingPlansFormApiError(res, t('errors.unexpected'));
      }
      approveKeyRef.current.delete(item.id);
      return res;
    },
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
      toast.error(resolveSuperadminBillingPlansManagementFeedback(err, t('errors.unexpected')), {
        id: 'superadmin-upgrade-approve-err',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      const mapKey = `${id}:${note}`;
      const key = getOrCreateKey(rejectKeyRef.current, mapKey);
      const res = await planUpgradesApi.rejectUpgradeRequest(id, note, key);
      if (!res.success) {
        throw createSuperadminBillingPlansFormApiError(res, t('errors.unexpected'));
      }
      rejectKeyRef.current.delete(mapKey);
      return res;
    },
    onSuccess: (res) => {
      toast.success(res.message, { id: 'superadmin-upgrade-reject-ok' });
      setRejectTarget(null);
      setRejectReason('');
      setRejectError('');
      invalidateAll();
    },
    onError: (err: unknown) => {
      setRejectError(resolveSuperadminBillingPlansManagementFeedback(err, t('errors.unexpected')));
    },
  });

  const handleApprove = async (item: UpgradeRequestItem) => {
    const ok = await confirm({
      title: t('upgrades.confirmApproveTitle'),
      message: t('upgrades.confirmApproveMessage', { gymName: item.gymName, planName: item.requestedPlanName }),
      type: 'info',
      confirmText: t('upgrades.approve'),
      cancelText: t('actions.cancel'),
    });
    if (!ok) return;
    approveMutation.mutate(item);
  };

  const handleRejectSubmit = (event: FormEvent) => {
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
          <h2 id="superadmin-upgrade-requests-heading" className="text-section-title font-bold text-text-primary">{t('upgrades.title')}</h2>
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
                  active ? 'border-primary bg-primary-subtle text-primary-text' : 'border-border bg-input text-text-secondary hover:bg-surface-hover hover:text-text-primary'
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
          {[1, 2].map((k) => <div key={k} className="h-16 rounded-xl bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />)}
        </div>
      ) : isError ? (
        <div className="p-6 text-center" role="alert">
          <p className="text-sm font-medium text-danger-text">{t('upgrades.loadFailed')}</p>
          <button type="button" onClick={() => void refetch()} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            {t('upgrades.retry')}
          </button>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-8 text-center text-sm text-text-secondary" data-testid="superadmin_billing_plans-upgrade-empty">{t('upgrades.empty')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 border-collapse text-start">
            <thead className="bg-floating text-xs uppercase tracking-wider text-text-secondary">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-3 text-start font-semibold">{t('upgrades.colGym')}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{t('upgrades.colPlanChange')}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{t('upgrades.colAmount')}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{t('upgrades.colStatus')}</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{t('upgrades.colNote')}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{t('upgrades.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {requests.map((item) => (
                <tr key={item.id} data-testid={`superadmin_billing_plans-upgrade-row-${item.id}`} className="hover:bg-surface-hover">
                  <td className="px-4 py-3.5"><div className="font-semibold text-text-primary">{item.gymName}</div><div className="text-xs text-text-secondary">{item.gymCode}</div></td>
                  <td className="px-4 py-3.5">
                    <div className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                      <span className="text-text-secondary">{item.currentPlanName ?? '—'}</span>
                      <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{item.requestedPlanName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums font-semibold text-text-primary">{formatCurrency(item.requestedPlanPriceMinor, item.currency, locale)}</td>
                  <td className="px-4 py-3.5"><span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-badge font-semibold ${STATUS_BADGE_CLASS[item.status]}`}>{t(`upgrades.status.${item.status}`)}</span></td>
                  <td className="px-4 py-3.5 max-w-60 truncate text-text-secondary" title={item.note ?? undefined}>{item.note ?? '—'}</td>
                  <td className="px-4 py-3.5 text-end">
                    {item.status === 'PENDING' ? (
                      <div className="inline-flex items-center justify-end gap-2">
                        <button type="button" onClick={() => void handleApprove(item)} disabled={approveMutation.isPending || rejectMutation.isPending} data-testid={`superadmin_billing_plans-upgrade-approve-${item.id}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-on-success hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
                          <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />{t('upgrades.approve')}
                        </button>
                        <button type="button" onClick={() => { setRejectTarget(item); setRejectReason(''); setRejectError(''); }} disabled={approveMutation.isPending || rejectMutation.isPending} data-testid={`superadmin_billing_plans-upgrade-reject-${item.id}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
                          <XCircle size={18} strokeWidth={2} aria-hidden="true" />{t('upgrades.reject')}
                        </button>
                      </div>
                    ) : <span className="text-xs text-text-secondary">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectTarget && (
        <SuperadminBillingPlansManagementUpgradeRejectModal
          target={rejectTarget}
          reason={rejectReason}
          error={rejectError}
          isPending={rejectMutation.isPending}
          onReasonChange={(v) => { setRejectReason(v); if (rejectError) setRejectError(''); }}
          onClose={() => setRejectTarget(null)}
          onSubmit={handleRejectSubmit}
        />
      )}
    </section>
  );
}
