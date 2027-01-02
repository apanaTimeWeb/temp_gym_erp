// RESPONSIBILITY: Renders Admin review table for gym membership_change_requests with Approve/Reject actions (Rules 15, 36, 79).
'use client';

import { useCallback, useRef, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  decideAdminChangeRequest,
  fetchAdminChangeRequests,
  type AdminChangeRequestItem,
} from '@/app/frontend_admin/admin_billing/billing_plans_catalog/api/admin_billing_plans_catalog_change_requests.api';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/hooks/useAdminBillingPlansCatalogConfirm';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/state/useAdminBillingPlansCatalogToastStore';
import { createAdminIdempotencyKey } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/utils/AdminBillingPlansCatalogCreateIdempotencyKey';

const STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-warning-bg text-warning-text',
  APPROVED: 'bg-success-bg text-success-text',
  REJECTED: 'bg-danger-bg text-danger-text',
};

/** Displays manager-submitted membership change requests and lets Admin approve/reject atomically. */
export default function AdminBillingPlansCatalogChangeRequestsPanel() {
  const t = useTranslations('admin_plans_change_requests');
  const queryClient = useQueryClient();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const showToast = useAdminNavigationLayoutToastStore((s) => s.showToast);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const idempotencyRef = useRef<Map<string, string>>(new Map());

  const query = useQuery({
    queryKey: ['admin-plans-change-requests', statusFilter],
    queryFn: async () => {
      const res = await fetchAdminChangeRequests(statusFilter);
      if (!res.success) throw new Error(res.message || t('error'));
      return res.data;
    },
  });

  const decideMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) => {
      const mapKey = `${id}:${status}`;
      let key = idempotencyRef.current.get(mapKey);
      if (!key) {
        key = createAdminIdempotencyKey();
        idempotencyRef.current.set(mapKey, key);
      }
      const res = await decideAdminChangeRequest(id, status, key);
      if (!res.success) throw new Error(res.message || t('error'));
      idempotencyRef.current.delete(mapKey);
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success', `chg-req-ok-${res.data.requestId}`);
      void queryClient.invalidateQueries({ queryKey: ['admin-plans-change-requests'] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : t('error');
      showToast(msg, 'error', 'chg-req-err');
    },
  });

  const handleDecision = useCallback(async (item: AdminChangeRequestItem, nextStatus: 'APPROVED' | 'REJECTED') => {
    const isApprove = nextStatus === 'APPROVED';
    const confirmed = await confirm({
      title: isApprove ? t('confirmApproveTitle') : t('confirmRejectTitle'),
      message: isApprove ? t('confirmApproveMessage') : t('confirmRejectMessage'),
      confirmText: isApprove ? t('approve') : t('reject'),
      type: isApprove ? 'info' : 'danger',
    });
    if (!confirmed) return;
    decideMutation.mutate({ id: item.id, status: nextStatus });
  }, [confirm, decideMutation, t]);

  const rows = query.data ?? [];
  const labelFor = (f: StatusFilter) => (
    f === 'PENDING' ? t('filterPending') : f === 'APPROVED' ? t('filterApproved') : f === 'REJECTED' ? t('filterRejected') : t('filterAll')
  );

  return (
    <section aria-labelledby="admin-change-requests-heading" className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="admin-change-requests-heading" className="text-section-title font-bold text-text-primary">{t('title')}</h2>
          <p className="text-caption text-text-secondary mt-0.5">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              data-testid={`admin_plans-chgreq-filter-${f.toLowerCase()}`}
              onClick={() => setStatusFilter(f)}
              className={`min-h-11 rounded-xl px-3.5 text-xs font-semibold cursor-pointer border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                statusFilter === f
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-input text-text-secondary border-border hover:bg-surface-hover'
              }`}
            >
              {labelFor(f)}
            </button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <div role="status" aria-busy="true" className="h-28 rounded-xl bg-input motion-safe:animate-pulse" />
      ) : query.isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4">
          <p className="text-sm font-medium text-danger-text">{t('error')}</p>
          <button type="button" onClick={() => { void query.refetch(); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary cursor-pointer hover:bg-surface-hover">
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {t('retry')}
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p data-testid="admin_plans-chgreq-empty" className="rounded-xl border border-border bg-input p-6 text-center text-sm text-text-secondary">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-highlight border-b border-border">
              <tr>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colBranch')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colType')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colPlan')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colReason')}</th>
                <th className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colStatus')}</th>
                <th className="py-3 px-4 text-end text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((item) => {
                const badgeCls = STATUS_STYLES[item.status] ?? 'bg-input text-text-secondary';
                const pending = item.status === 'PENDING';
                return (
                  <tr key={item.id} data-testid={`admin_plans-chgreq-row-${item.id}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-4 text-sm text-text-primary whitespace-nowrap">{item.branchName ?? '—'}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-text-primary whitespace-nowrap">{item.requestType}</td>
                    <td className="py-3 px-4 text-sm text-text-secondary whitespace-nowrap">{item.planName ?? '—'}</td>
                    <td className="py-3 px-4 text-sm text-text-secondary max-w-xs break-words">{item.reason ?? '—'}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-badge font-semibold ${badgeCls}`}>{item.status}</span>
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap">
                      {pending ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={decideMutation.isPending}
                            data-testid={`admin_plans-chgreq-approve-${item.id}`}
                            onClick={() => { void handleDecision(item, 'APPROVED'); }}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success px-3 text-xs font-semibold text-on-success cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          >
                            <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                            {t('approve')}
                          </button>
                          <button
                            type="button"
                            disabled={decideMutation.isPending}
                            data-testid={`admin_plans-chgreq-reject-${item.id}`}
                            onClick={() => { void handleDecision(item, 'REJECTED'); }}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-danger px-3 text-xs font-semibold text-on-danger cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          >
                            <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                            {t('reject')}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-text-secondary">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
