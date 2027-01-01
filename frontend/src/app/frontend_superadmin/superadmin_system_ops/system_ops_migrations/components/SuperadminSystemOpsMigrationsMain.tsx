// RESPONSIBILITY: Renders the Superadmin schema rollout screen. Delegates query, mutation, confirmation, and cache logic to the page hook.
'use client';

import { AlertTriangle, Database, Loader2 } from 'lucide-react';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import SuperadminSystemOpsMigrationsEmptyState from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/components/SuperadminSystemOpsMigrationsEmptyState';
import SuperadminSystemOpsMigrationsMigrationStatusBadge from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/components/SuperadminSystemOpsMigrationsMigrationStatusBadge';
import { useSuperadminSystemOpsMigrationsMainViewModel } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/hooks/useSuperadminSystemOpsMigrationsMainViewModel';
import { formatDate } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFormatters';

const TABLE_COLUMN_COUNT = 5;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Renders the Superadmin schema rollout screen. Delegates query, mutation, confirmation, and cache logic to the page hook.
 * @dependencies Uses the existing feature-local API, query, state, and approved UI/infrastructure contracts imported by this component.
 * @edge-case Interactive, loading, empty, error, disabled, and repeated-action paths must remain recoverable through the owning feature contract.
 */
export default function SuperadminSystemOpsMigrationsMain() {
  const vm = useSuperadminSystemOpsMigrationsMainViewModel();

  if (vm.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={vm.t('ui.loading_schema_rollouts_9804507')}
        className="space-y-4 min-w-0 max-w-full overflow-x-hidden"
        data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-page"
      >
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (vm.isError) {
    return (
      <div role="alert" className="rounded-xl border border-border bg-card p-8 text-center">
        <AlertTriangle size={18} strokeWidth={2} className="mx-auto mb-3 text-danger-text" aria-hidden="true" />
        <p className="font-semibold text-text-primary">{vm.t('ui.schema_rollout_history_could_not_be_loaded_dea6d68')}</p>
        <button
          type="button"
          onClick={() => void vm.refetch()}
          className="min-h-11 min-w-11 mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95"
          data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-superadmin_system_ops_migrations-migrations-main-retry"
        >
          {vm.t('ui.retry_72295fa')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 w-full min-w-0 max-w-full overflow-x-hidden">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary">{vm.t('ui.schema_rollouts_af7888a')}</h1>
          <p className="text-text-secondary text-sm mt-1">
            {vm.t('ui.manage_and_track_database_schema_migrations_across_a_e149a61')}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start shrink-0">
          <div>
            <label htmlFor="superadmin-migration-version" className="sr-only">
              {vm.t('ui.target_schema_version_8f3ab78')}
            </label>
            <input
              id="superadmin-migration-version"
              type="text"
              value={vm.versionInput}
              onChange={(event) => vm.setVersionInput(event.target.value)}
              placeholder={vm.t('ui.e_g_v1_6_0_b356f2d')}
              aria-invalid={Boolean(vm.validationMessage)}
              aria-describedby={vm.validationMessage ? 'superadmin-migration-version-error' : undefined}
              disabled={vm.isDeploying}
              className="min-h-11 w-full sm:w-44 px-3 py-2 bg-input border border-border-input focus:border-border-focus rounded-xl text-sm text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base"
              data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-superadmin_system_ops_migrations-migrations-main-version"
            />
            {vm.validationMessage ? (
              <p
                id="superadmin-migration-version-error"
                className="mt-1 text-xs text-danger-text"
                role="alert"
                data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-superadmin_system_ops_migrations-migrations-main-validation"
              >
                {vm.validationMessage}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => void vm.handleRollout()}
            disabled={vm.isDeploying}
            aria-busy={vm.isDeploying}
            className="min-h-11 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 rounded-xl text-sm font-semibold shadow-card disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-migrations-main-action-1"
          >
            {vm.isDeploying ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Database size={18} strokeWidth={2} aria-hidden="true" />
            )}
            {vm.isDeploying ? vm.t('ui.deploying') : vm.t('ui.deploy_new_schema_2caa745')}
          </button>
        </div>
      </section>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className={MOBILE_CARD_TABLE_CLASSES}>
            <thead className="sticky top-0 z-20 bg-floating border-b border-border">
              <tr
                className="border-b border-border"
                data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-migrations-main-action-2"
              >
                <th
                  scope="col"
                  className="sticky start-0 z-20 bg-floating border-b border-e border-border px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary text-start"
                >
                  {vm.t('ui.version')}
                </th>
                <th
                  scope="col"
                  className="border-b border-border px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary text-start"
                >
                  {vm.t('ui.description')}
                </th>
                <th
                  scope="col"
                  className="border-b border-border px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary text-start"
                >
                  {vm.t('ui.target')}
                </th>
                <th
                  scope="col"
                  className="border-b border-border px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary text-start"
                >
                  {vm.t('ui.status')}
                </th>
                <th
                  scope="col"
                  className="border-b border-border px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary text-start"
                >
                  {vm.t('ui.applied_date_3a20841')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {vm.migrations.map((migration) => (
                <tr
                  key={migration.id}
                  tabIndex={0}
                  className="hover:bg-surface-hover group motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring focus-visible:ring-inset"
                  data-testid={`superadmin_system_ops_migrations-system-ops-migrations-main-item-migration-id-3-${String(migration.id)}`}
                >
                  <td
                    className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b border-e border-border px-6 py-4 motion-safe:transition-colors motion-safe:duration-fast"
                    data-mobile-label={vm.t('ui.version')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-text-primary">{displayValue(migration.version)}</span>
                      <CopyButton
                        value={migration.version}
                        label={vm.t('ui.a11y_copy_version', { version: migration.version })}
                      />
                    </div>
                  </td>
                  <td className="border-b border-border px-6 py-4" data-mobile-label={vm.t('ui.description')}>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="text-sm text-text-primary">{displayValue(migration.description)}</p>
                      {migration.errorLog ? (
                        <p className="text-xs text-danger-text flex items-center gap-1">
                          <AlertTriangle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                          <span>{vm.t('ui.migration_failed_safe_summary')}</span>
                        </p>
                      ) : null}
                    </div>
                  </td>
                  <td className="border-b border-border px-6 py-4 text-sm text-text-secondary" data-mobile-label={vm.t('ui.target')}>
                    {displayValue(migration.targetTenants)}
                  </td>
                  <td className="border-b border-border px-6 py-4" data-mobile-label={vm.t('ui.status')}>
                    <SuperadminSystemOpsMigrationsMigrationStatusBadge status={migration.status} />
                  </td>
                  <td className="border-b border-border px-6 py-4 text-sm text-text-secondary" data-mobile-label={vm.t('ui.applied_date_3a20841')}>
                    {formatDate(migration.appliedAt)}
                  </td>
                </tr>
              ))}
              {vm.migrations.length === 0 ? (
                <tr data-testid="superadmin_system_ops_migrations-superadmin-system-ops-migrations-main-migrations-main-action-4">
                  <td colSpan={TABLE_COLUMN_COUNT} className="px-6 py-8 text-center">
                    <SuperadminSystemOpsMigrationsEmptyState />
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
