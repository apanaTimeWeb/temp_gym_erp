// RESPONSIBILITY: Renders gym equipment inventory CRUD panel inside Admin Branches Directory (Rules 15, 36, 79).
'use client';

import { useContext, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

import { ConfirmContext } from '@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutConfirmProvider';

import {
  createEquipmentItem,
  deleteEquipmentItem,
  fetchEquipmentBranchOptions,
  fetchEquipmentList,
  updateEquipmentItem,
  type EquipmentItem,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/api/admin_gyms_branches_directory_equipment.api';
import { ADMIN_BRANCHES_QUERY_KEYS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryQueryKeys';
import { createBranchIdempotencyKey } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryIdempotency';
import { getSafeBranchesDirectoryErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';

const STATUS_OPTIONS = ['ACTIVE', 'MAINTENANCE', 'RETIRED'] as const;
const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'bg-success-bg text-success-text',
  MAINTENANCE: 'bg-warning-bg text-warning-text',
  RETIRED: 'bg-input text-text-secondary',
};

/** Manages gym-wide branch equipment inventory (add, update status/qty, soft-delete). */
export default function AdminGymsBranchesDirectoryEquipmentPanel() {
  const t = useTranslations('admin_gyms_equipment');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, role: user?.role, userId: user?.id }),
    [user?.tenantId, user?.role, user?.id],
  );
  const confirmCtx = useContext(ConfirmContext);
  const idemRef = useRef<Map<string, string>>(new Map());

  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [formError, setFormError] = useState<string | null>(null);

  const equipmentListKey = ADMIN_BRANCHES_QUERY_KEYS.scopedKey(tenantScope, 'equipment');
  const branchOptsKey = ADMIN_BRANCHES_QUERY_KEYS.scopedKey(tenantScope, 'equipment-branches');

  const branchesQuery = useQuery({
    queryKey: branchOptsKey,
    queryFn: async () => (await fetchEquipmentBranchOptions()).data,
  });

  const listQuery = useQuery({
    queryKey: equipmentListKey,
    queryFn: async () => (await fetchEquipmentList()).data,
  });

  const getOrCreateKey = (mapKey: string): string => {
    let idem = idemRef.current.get(mapKey);
    if (!idem) {
      idem = createBranchIdempotencyKey();
      idemRef.current.set(mapKey, idem);
    }
    return idem;
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const qtyNum = Math.max(1, Math.trunc(Number(quantity) || 1));
      const payload = {
        branchId,
        name: name.trim(),
        ...(assetCode.trim() ? { assetCode: assetCode.trim() } : {}),
        category: 'GENERAL',
        quantity: qtyNum,
        status: 'ACTIVE' as const,
      };
      const k = `add:${JSON.stringify(payload)}`;
      const res = await createEquipmentItem(payload, getOrCreateKey(k));
      idemRef.current.delete(k);
      return res;
    },
    onSuccess: (res) => {
      setName(''); setAssetCode(''); setQuantity('1'); setFormError(null);
      toast.success(res.message, { id: 'eq-add-ok' });
      void queryClient.invalidateQueries({ queryKey: equipmentListKey });
    },
    onError: (err: unknown) => {
      toast.error(getSafeBranchesDirectoryErrorMessage(err, t('error')), { id: 'eq-add-err' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: (typeof STATUS_OPTIONS)[number] }) => {
      const k = `st:${id}:${status}`;
      const res = await updateEquipmentItem(id, { status }, getOrCreateKey(k));
      idemRef.current.delete(k);
      return res;
    },
    onSuccess: (res) => {
      toast.success(res.message, { id: `eq-st-${res.data.id}` });
      void queryClient.invalidateQueries({ queryKey: equipmentListKey });
    },
    onError: (err: unknown) => toast.error(getSafeBranchesDirectoryErrorMessage(err, t('error')), { id: 'eq-st-err' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const k = `del:${id}`;
      const res = await deleteEquipmentItem(id, getOrCreateKey(k));
      idemRef.current.delete(k);
      return res;
    },
    onSuccess: (res) => {
      toast.success(res.message, { id: `eq-del-${res.data.id}` });
      void queryClient.invalidateQueries({ queryKey: equipmentListKey });
    },
    onError: (err: unknown) => toast.error(getSafeBranchesDirectoryErrorMessage(err, t('error')), { id: 'eq-del-err' }),
  });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!branchId) { setFormError(t('validationBranch')); return; }
    if (name.trim().length < 2) { setFormError(t('validationName')); return; }
    setFormError(null);
    createMutation.mutate();
  };

  const handleDelete = async (item: EquipmentItem) => {
    if (!confirmCtx) return;
    const ok = await confirmCtx.confirm({
      title: t('confirmDeleteTitle'),
      message: t('confirmDeleteMessage', { name: item.name }),
      confirmText: t('delete'),
      type: 'danger',
    });
    if (!ok) return;
    deleteMutation.mutate(item.id);
  };

  const branches = branchesQuery.data ?? [];
  const items = listQuery.data ?? [];
  const inputCls = 'min-h-11 rounded-xl border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <section aria-labelledby="admin-equipment-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
      <div className="flex items-start gap-2.5">
        <Dumbbell size={20} strokeWidth={2} aria-hidden="true" className="text-primary-text mt-0.5 shrink-0" />
        <div>
          <h2 id="admin-equipment-heading" className="text-section-title font-bold text-text-primary">{t('title')}</h2>
          <p className="text-caption text-text-secondary mt-0.5">{t('subtitle')}</p>
        </div>
      </div>

      <form noValidate onSubmit={handleAdd} data-testid="admin_eq-create-form" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-1">
          <label htmlFor="admin-eq-branch" className="block text-xs font-medium text-text-secondary mb-1">{t('colBranch')}</label>
          <select id="admin-eq-branch" data-testid="admin_eq-branch" value={branchId} aria-invalid={Boolean(formError && !branchId)} aria-describedby={formError ? 'admin-eq-form-error' : undefined} onChange={(e) => { setBranchId(e.target.value); if (formError) setFormError(null); }} className={`${inputCls} w-full`}>
            <option value="">{t('selectBranch')}</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="admin-eq-name" className="block text-xs font-medium text-text-secondary mb-1">{t('colName')}</label>
          <input id="admin-eq-name" data-testid="admin_eq-name" type="text" maxLength={140} value={name} aria-invalid={Boolean(formError && name.trim().length < 2)} aria-describedby={formError ? 'admin-eq-form-error' : undefined} onChange={(e) => { setName(e.target.value); if (formError) setFormError(null); }} placeholder={t('namePlaceholder')} className={`${inputCls} w-full`} />
        </div>
        <div>
          <label htmlFor="admin-eq-code" className="block text-xs font-medium text-text-secondary mb-1">{t('colCode')}</label>
          <input id="admin-eq-code" data-testid="admin_eq-code" type="text" maxLength={64} value={assetCode} onChange={(e) => setAssetCode(e.target.value)} placeholder="EQ-001" className={`${inputCls} w-full`} />
        </div>
        <div>
          <label htmlFor="admin-eq-qty" className="block text-xs font-medium text-text-secondary mb-1">{t('colQty')}</label>
          <input id="admin-eq-qty" data-testid="admin_eq-qty" type="number" min="1" max="10000" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={`${inputCls} w-full tabular-nums`} />
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" disabled={createMutation.isPending} data-testid="admin_eq-submit" className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            {t('add')}
          </button>
        </div>
        {formError && <p id="admin-eq-form-error" role="alert" className="sm:col-span-2 lg:col-span-6 text-xs font-medium text-danger-text">{formError}</p>}
      </form>

      {listQuery.isPending ? (
        <div role="status" aria-busy="true" className="h-24 rounded-xl bg-input motion-safe:animate-pulse" />
      ) : listQuery.isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4">
          <p className="text-sm font-medium text-danger-text">{t('error')}</p>
          <button type="button" onClick={() => { void listQuery.refetch(); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {t('retry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <p data-testid="admin_eq-empty" className="rounded-xl border border-border bg-input p-6 text-center text-sm text-text-secondary">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-highlight border-b border-border">
              <tr>
                <th scope="col" className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colName')}</th>
                <th scope="col" className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colCode')}</th>
                <th scope="col" className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colBranch')}</th>
                <th scope="col" className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colQty')}</th>
                <th scope="col" className="py-3 px-4 text-start text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colStatus')}</th>
                <th scope="col" className="py-3 px-4 text-end text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id} data-testid={`admin_eq-row-${item.id}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4 text-sm font-medium text-text-primary whitespace-nowrap">{item.name}</td>
                  <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">{item.assetCode ?? '—'}</td>
                  <td className="py-3 px-4 text-sm text-text-secondary whitespace-nowrap">{item.branchName ?? '—'}</td>
                  <td className="py-3 px-4 text-sm text-text-primary whitespace-nowrap tabular-nums">{item.quantity}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      aria-label={`${item.name} status`}
                      data-testid={`admin_eq-status-${item.id}`}
                      value={item.status}
                      disabled={statusMutation.isPending}
                      onChange={(e) => statusMutation.mutate({ id: item.id, status: e.target.value as (typeof STATUS_OPTIONS)[number] })}
                      className={`min-h-11 rounded-lg border border-border-input px-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${STATUS_BADGE[item.status] ?? 'bg-input text-text-primary'}`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-floating text-text-primary">{opt}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-end whitespace-nowrap">
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      aria-label={`${t('delete')} ${item.name}`}
                      data-testid={`admin_eq-delete-${item.id}`}
                      onClick={() => { void handleDelete(item); }}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
