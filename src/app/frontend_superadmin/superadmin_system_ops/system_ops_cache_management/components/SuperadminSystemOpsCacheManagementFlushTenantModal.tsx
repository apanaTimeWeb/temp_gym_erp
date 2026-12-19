// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Flush Tenant Modal using its declared props and feature-local hooks.
'use client';

import { useMemo, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import SuperadminSystemOpsCacheManagementFlushTenantModalFooter from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementFlushTenantModalFooter';
import SuperadminSystemOpsCacheManagementFlushTenantModalHeader from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementFlushTenantModalHeader';
import SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControls from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControls';
import SuperadminSystemOpsCacheManagementFlushTenantModalTenantList from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementFlushTenantModalTenantList';
import { useSuperadminSystemOpsCacheManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementDialogA11y';
import { useSuperadminSystemOpsCacheManagementFlushTenantMutation } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementFlushTenantMutation';
import { useSuperadminSystemOpsCacheManagementTenants } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementTenants';
import { useSuperadminSystemOpsCacheManagementUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementUnsavedChangesGuard';

import type { SuperadminFlushTenantModalProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_flush_tenant_modal.types';
import type { SuperadminInfrastructureFlushIntent } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_mutation.types';

/**
 * @description Renders the tenant-scoped Redis cache flush modal with search, multi-select, confirmation, and focus containment.
 * @dependencies Uses module-local tenant query, flush mutation, unsaved-changes guard, and dialog a11y hooks.
 * @edge-case Protects selected tenants against accidental discard and reuses idempotency key on retry.
 */
export default function SuperadminSystemOpsCacheManagementFlushTenantModal({
  isOpen,
  onClose,
  onFlush,
}: SuperadminFlushTenantModalProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  const [search, setSearch] = useState('');
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const idempotencyIntentRef = useRef<SuperadminInfrastructureFlushIntent | null>(null);
  const { confirm } = useConfirm();
  const tenantsQuery = useSuperadminSystemOpsCacheManagementTenants(isOpen);

  const tenants = useMemo(() => tenantsQuery.data?.data ?? [], [tenantsQuery.data?.data]);
  const filteredTenants = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? tenants.filter((tenant) => tenant.name.toLowerCase().includes(query) || tenant.id.toLowerCase().includes(query))
      : tenants;
  }, [search, tenants]);

  const flushMutation = useSuperadminSystemOpsCacheManagementFlushTenantMutation(
    onFlush,
    selectedTenantIds,
    idempotencyIntentRef,
    async () =>
      confirm({
        title: t('ui.confirm_flush_tenant_title'),
        message: t('ui.confirm_flush_tenant_message', { count: selectedTenantIds.length }),
        confirmText: t('ui.flush_cache_action'),
        cancelText: t('ui.cancel_action'),
        type: 'warning',
      }).catch(() => false),
    (completed) => {
      idempotencyIntentRef.current = null;
      if (!completed) return;
      setSelectedTenantIds([]);
      setSearch('');
      onClose();
    },
  );

  const isDirty = selectedTenantIds.length > 0;
  const handleClose = () => {
    if (flushMutation.isPending) return;
    idempotencyIntentRef.current = null;
    setSelectedTenantIds([]);
    setSearch('');
    onClose();
  };

  useSuperadminSystemOpsCacheManagementUnsavedChangesGuard(
    isOpen && isDirty && !flushMutation.isPending,
    t('ui.unsaved_cache_flush_selection'),
  );
  const dialogRef = useSuperadminSystemOpsCacheManagementDialogA11y(isOpen, handleClose);

  if (!isOpen) return null;

  const toggleTenant = (tenantId: string) =>
    setSelectedTenantIds((previous) =>
      previous.includes(tenantId) ? previous.filter((id) => id !== tenantId) : [...previous, tenantId],
    );

  const selectVisibleTenants = () =>
    setSelectedTenantIds((previous) => [...new Set([...previous, ...filteredTenants.map((tenant) => tenant.id)])]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-flush-tenant-title"
      data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-dialog"
      ref={dialogRef}
    >
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-overlay shadow-dialog motion-safe:animate-in motion-safe:zoom-in-95">
        <div className="shrink-0">
          <SuperadminSystemOpsCacheManagementFlushTenantModalHeader isPending={flushMutation.isPending} onClose={handleClose} />
          <SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControls
            search={search}
            filteredCount={filteredTenants.length}
            onSearchChange={setSearch}
            onSelectAll={selectVisibleTenants}
            onClear={() => setSelectedTenantIds([])}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          <SuperadminSystemOpsCacheManagementFlushTenantModalTenantList
            isPending={tenantsQuery.isPending}
            isError={tenantsQuery.isError}
            tenants={tenants}
            filteredTenants={filteredTenants}
            selectedTenantIds={selectedTenantIds}
            onRetry={() => void tenantsQuery.refetch()}
            onToggle={toggleTenant}
          />
        </div>
        <div className="shrink-0">
          <SuperadminSystemOpsCacheManagementFlushTenantModalFooter
            isPending={flushMutation.isPending}
            isTenantQueryPending={tenantsQuery.isPending}
            selectedCount={selectedTenantIds.length}
            onClose={handleClose}
            onFlush={() => {
              void flushMutation.mutateAsync().catch(() => false);
            }}
          />
        </div>
      </div>
    </div>
  );
}
