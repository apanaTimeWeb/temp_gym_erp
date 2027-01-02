"use client";
// RESPONSIBILITY: Displays pending staff salary advance requests with accessible Approve & Reject actions backed by double-entry ledger APIs.
// DATA FLOW: PendingApi -> TanStack Query -> ConfirmModal -> PATCH /approve|reject -> invalidate admin_hr caches + toast.

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AdminFinanceSalaryAdvancePendingApi, type PendingSalaryAdvance } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/api/admin_finance_salary_advance_management_pending.api';
import { ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/constants/AdminFinanceSalaryAdvanceManagementQueryKeys';
import { AdminFinanceSalaryAdvanceManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementFormatCurrency';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/hooks/useAdminFinanceSalaryAdvanceManagementConfirm';
import { usePermissions } from '@/lib/usePermissions';
import { toast } from '@/lib/toast';

export default function AdminFinanceSalaryAdvanceManagementPendingPanel() {
  const locale = useLocale();
  const t = useTranslations('admin_finance_salary_advance_management');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const [busyId, setBusyId] = useState<string | null>(null);

  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const pendingQuery = useQuery({
    queryKey: ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.scopedKey(scope, 'pending-advances'),
    queryFn: async () => (await AdminFinanceSalaryAdvancePendingApi.listPending()).data,
  });

  const decideMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'APPROVE' | 'REJECT' }) => {
      const idem = crypto.randomUUID();
      return action === 'APPROVE'
        ? AdminFinanceSalaryAdvancePendingApi.approve(id, idem)
        : AdminFinanceSalaryAdvancePendingApi.reject(id, idem);
    },
    onSuccess: async (res, vars) => {
      toast.success(
        vars.action === 'APPROVE' ? t('pendingApproveSuccess') : t('pendingRejectSuccess'),
        { id: `advance-decide-${vars.id}` },
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.all });
      return res;
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error && err.message ? err.message : t('pendingActionError'), { id: 'advance-decide-error' });
    },
    onSettled: () => setBusyId(null),
  });

  const handleDecision = async (item: PendingSalaryAdvance, action: 'APPROVE' | 'REJECT') => {
    const amountText = AdminFinanceSalaryAdvanceManagementFormatCurrency(item.amountMinor, item.currency, locale);
    const ok = await confirm({
      title: action === 'APPROVE' ? t('pendingApproveTitle') : t('pendingRejectTitle'),
      message: action === 'APPROVE'
        ? t('pendingApproveMessage', { name: item.staffName, amount: amountText })
        : t('pendingRejectMessage', { name: item.staffName, amount: amountText }),
      confirmText: action === 'APPROVE' ? t('pendingApproveBtn') : t('pendingRejectBtn'),
      type: action === 'APPROVE' ? 'info' : 'danger',
    });
    if (!ok) return;
    setBusyId(item.id);
    decideMutation.mutate({ id: item.id, action });
  };

  const items = pendingQuery.data ?? [];

  return (
    <section
      aria-labelledby="pending-salary-advances-heading"
      data-testid="finance_salary_advance_management-pending-panel"
      className="w-full rounded-xl border border-border bg-card p-4 sm:p-6 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 id="pending-salary-advances-heading" className="text-lg font-bold text-text-primary">
            {t('pendingTitle')}
          </h2>
          <p className="text-xs text-secondary mt-0.5">{t('pendingSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => void pendingQuery.refetch()}
          className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="finance_salary_advance_management-pending-refresh"
        >
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
          {t('retry')}
        </button>
      </div>

      {pendingQuery.isPending ? (
        <div className="space-y-2" aria-busy="true">
          <div className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      ) : pendingQuery.isError ? (
        <div role="alert" className="rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text">
          {t('pendingLoadError')}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-floating px-4 py-6 text-center text-sm text-secondary">
          {t('pendingEmpty')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 border-collapse text-start">
            <thead className="bg-floating text-secondary">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider">{t('pendingColStaff')}</th>
                <th scope="col" className="px-4 py-3 text-end text-xs font-semibold uppercase tracking-wider">{t('pendingColAmount')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider">{t('pendingColReason')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider">{t('pendingColStatus')}</th>
                <th scope="col" className="px-4 py-3 text-end text-xs font-semibold uppercase tracking-wider">{t('pendingColActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-surface-hover">
                    <td className="px-4 py-3 text-sm font-medium text-text-primary">{item.staffName}</td>
                    <td className="px-4 py-3 text-end text-sm font-bold text-text-primary tabular-nums whitespace-nowrap">
                      {AdminFinanceSalaryAdvanceManagementFormatCurrency(item.amountMinor, item.currency, locale)}
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary">{item.reason?.trim() || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(item, 'APPROVE')}
                          data-testid={`advance-approve-${item.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        >
                          {isBusy ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={16} strokeWidth={2} aria-hidden="true" />}
                          {t('pendingApproveBtn')}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(item, 'REJECT')}
                          data-testid={`advance-reject-${item.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        >
                          <X size={16} strokeWidth={2} aria-hidden="true" />
                          {t('pendingRejectBtn')}
                        </button>
                      </div>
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
