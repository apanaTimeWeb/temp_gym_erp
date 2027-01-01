// RESPONSIBILITY: Renders/orchestrates SuperadminPlatformConfigurationIntegrationsGenerateApiKeyModal within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the validated Superadmin API-key generation form and one-time generated-secret result.
import { useEffect, useRef, useState } from 'react';

import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { useSuperadminPlatformConfigurationIntegrationsManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/hooks/useSuperadminPlatformConfigurationIntegrationsManagementDialogA11y';
import { useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKeyForm } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/hooks/useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKeyForm';
import { useSuperadminPlatformConfigurationIntegrationsManagementUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/hooks/useSuperadminPlatformConfigurationIntegrationsManagementUnsavedChangesGuard';
import { API_KEY_LABEL_MAX_LENGTH } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/schemas/superadmin_platform_configuration_integrations_management_generate_api_key.schemas';

import type { SuperadminGenerateApiKeyModalProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/types/superadmin_platform_configuration_integrations_management_generate_api_key.types';


/**
 * @description Renders the validated Superadmin API-key generation form and one-time generated-secret result.
 * @dependencies Uses the existing feature-local API, query, state, and approved UI/infrastructure contracts imported by this component.
 * @edge-case Interactive, loading, empty, error, disabled, and repeated-action paths must remain recoverable through the owning feature contract.
 */
export default function SuperadminPlatformConfigurationIntegrationsManagementGenerateApiKeyModal({ isOpen, tenants, onClose }: SuperadminGenerateApiKeyModalProps) {
  const t = useTranslations('superadmin_platform_configuration_integrations');
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const secretResultRef = useRef<HTMLDivElement>(null);
  const [isSecretVisible, setIsSecretVisible] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const { form, mutation, generatedSecret, resetForm, handleSubmit: submitApiKey } = useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKeyForm();
  const isRedactedReplay = generatedSecret === '[REDACTED_ONE_TIME_SECRET]';
  useEffect(() => { if (generatedSecret) secretResultRef.current?.focus(); }, [generatedSecret]);
  const { register, handleSubmit, setValue, watch, formState: { errors, isDirty } } = form;
  const { confirm } = useConfirm();

  useSuperadminPlatformConfigurationIntegrationsManagementUnsavedChangesGuard(Boolean(isOpen && isDirty && !mutation.isPending && !generatedSecret), t('ui.unsaved_api_key_discard'));

  const requestClose = async () => {
    if (mutation.isPending) return;
    if (isDirty && !generatedSecret) {
      const shouldClose = await confirm({
        title: t('ui.discard_api_key_changes_title'),
        message: t('ui.discard_api_key_changes_message'),
        type: 'warning',
        confirmText: t('ui.discard_changes_action'),
        cancelText: t('ui.keep_editing_action'),
      }).catch(() => false);
      if (!shouldClose) return;
    }
    // Clear both the one-time secret UI state and TanStack's retained mutation result.
    setIsSecretVisible(false);
    setHasCopied(false);
    resetForm();
    mutation.reset?.();
    onClose();
  };

  const handleCopySecret = async () => {
    if (!generatedSecret || isRedactedReplay) return;
    try {
      await navigator.clipboard.writeText(generatedSecret);
      setHasCopied(true);
    } catch {
      toast.error(t('ui.copy_failed'), { id: 'superadmin-integrations-copy-failed' });
    }
  };

  const dialogRef = useSuperadminPlatformConfigurationIntegrationsManagementDialogA11y(isOpen, () => void requestClose());

  if (!isOpen) return null;

  const renderFormErrorBanner = () => {
    if (errors.root?.server?.message) {
      return (
        <p role="alert" className="rounded-lg border border-border bg-danger-bg p-3 text-sm text-danger-text">
          {String(errors.root.server.message)}
        </p>
      );
    }
    if (mutation.error) {
      return (
        <p role="alert" className="rounded-lg border border-border bg-danger-bg p-3 text-sm text-danger-text">
          {t('ui.action_failed_retry')}
        </p>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in" role="dialog" aria-modal="true" aria-labelledby="superadmin-generate-api-key-title" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-dialog-1" ref={dialogRef}>
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-overlay shadow-dialog motion-safe:animate-in motion-safe:zoom-in-95">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary-subtle p-2 text-primary-text"><KeyRound size={18} strokeWidth={2} aria-hidden="true" /></div>
            <div>
              <h2 id="superadmin-generate-api-key-title" className="text-xl font-bold text-text-primary">{t('ui.generate_api_key_8f42c1c')}</h2>
              <p className="text-sm text-text-secondary">{t('ui.issue_developer_access_for_a_tenant_4006108')}</p>
            </div>
          </div>
          <button ref={closeButtonRef} data-autofocus="true" type="button" onClick={() => void requestClose()} aria-label={t('ui.close_generate_api_key_dialog_c23433d')} className="min-h-11 min-w-11 rounded-full p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-close-1">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {generatedSecret ? (
          <div ref={secretResultRef} tabIndex={-1} role="status" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto space-y-5 p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <div className="rounded-lg border border-border bg-success-bg p-4">
              <div className="mb-2 flex items-center gap-2 text-success-text"><Check size={18} strokeWidth={2} aria-hidden="true" /> {t('ui.api_key_generated_bdaad62')}</div>
              <p className="text-sm text-text-secondary">{t('ui.this_secret_is_shown_only_in_this_dialog_store_i_d0ceb38')}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{t('ui.secret_key_9e8f412')}</p>
                {!isRedactedReplay ? (
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setIsSecretVisible((prev) => !prev)} aria-pressed={isSecretVisible} aria-label={t(isSecretVisible ? 'ui.hide_secret' : 'ui.reveal_secret')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="superadmin_platform_configuration_integrations-secret-reveal-toggle">
                      {isSecretVisible ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
                    </button>
                    <button type="button" onClick={() => void handleCopySecret()} aria-label={t(hasCopied ? 'ui.copied_secret' : 'ui.copy_secret')} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="superadmin_platform_configuration_integrations-secret-copy-button">
                      {hasCopied ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : <Copy size={16} strokeWidth={2} aria-hidden="true" />}
                      {t(hasCopied ? 'ui.copied_secret' : 'ui.copy_secret')}
                    </button>
                  </div>
                ) : null}
              </div>
              <code className="block break-all text-sm text-primary-text" data-testid="superadmin_platform_configuration_integrations-generated-secret">
                {isRedactedReplay || isSecretVisible ? generatedSecret : '••••••••••••••••••••••••'}
              </code>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => void requestClose()} className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-control-1">{t('ui.done_e959410')}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(submitApiKey)} className="flex min-h-0 flex-1 flex-col" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-superadmingenerateapikeymodal-form-submit-1">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              {renderFormErrorBanner()}
              <div>
                <label htmlFor="superadmin-api-key-label" className="mb-1 block text-sm font-medium text-text-secondary">{t('ui.key_label_dd9cb71')}</label>
                <input id="superadmin-api-key-label" type="text" maxLength={API_KEY_LABEL_MAX_LENGTH} autoComplete="off" placeholder={t('ui.e_g_zapier_integration_42858ed')} {...register('label')} className="min-h-11 w-full rounded-lg border border-border-input bg-input px-4 py-2.5 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors" aria-invalid={errors.label ? 'true' : 'false'} aria-describedby={errors.label ? 'superadmin-api-key-label-error' : undefined} data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-modal-control-2-1" />
                {errors.label && <p id="superadmin-api-key-label-error" className="mt-1 text-xs text-danger-text">{t(errors.label.message === 'validation.label_min_length' ? 'ui.validation_label_min' : 'ui.validation_invalid')}</p>}
              </div>

              <div role="group" aria-labelledby="superadmin-api-key-tenant-label" aria-describedby={errors.tenantId ? 'superadmin-api-key-tenant-error' : undefined}>
                <label id="superadmin-api-key-tenant-label" className="mb-1 block text-sm font-medium text-text-secondary">{t('ui.tenant_gym_7a44dc6')}</label>
                <SearchableDropdown
                  aria-labelledby="superadmin-api-key-tenant-label"
                  data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-generate-api-key-tenant"
                  value={watch('tenantId')}
                  onChange={(value) => setValue('tenantId', String(value), { shouldDirty: true, shouldValidate: true })}
                  options={tenants.map((tenant) => ({ value: tenant.id, label: `${tenant.name} (${tenant.id})` }))}
                  placeholder={t('ui.select_a_tenant_199324c')}
                  className="bg-input border-border-input text-sm"
                />
                {errors.tenantId && <p id="superadmin-api-key-tenant-error" className="mt-1 text-xs text-danger-text">{t(errors.tenantId.message === 'validation.tenant_required' ? 'ui.validation_tenant_required' : 'ui.validation_invalid')}</p>}
              </div>

              <fieldset aria-invalid={errors.scopes ? 'true' : 'false'} aria-describedby={errors.scopes ? 'superadmin-api-key-scopes-error' : undefined}>
                <legend className="mb-2 text-sm font-medium text-text-secondary">{t('ui.api_scopes_fa86913')}</legend>
                <div className="flex flex-wrap gap-4">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-primary">
                    <input type="checkbox" value="READ" {...register('scopes')} className="h-5 w-5 rounded border-border-input text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-export-1" />
                    {t('ui.read_data_export_e5c2db3')}
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-primary">
                    <input type="checkbox" value="WRITE" {...register('scopes')} className="h-5 w-5 rounded border-border-input text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-modal-control-4-1" />
                    {t('ui.write_mutations_6da4a03')}
                  </label>
                </div>
                {errors.scopes && <p id="superadmin-api-key-scopes-error" className="mt-1 text-xs text-danger-text">{t(errors.scopes.message === 'validation.scope_required' ? 'ui.validation_scope_required' : 'ui.validation_invalid')}</p>}
              </fieldset>

              <div className="rounded-lg border border-border bg-warning-bg p-3">
                <p className="text-xs text-warning-text"><strong>{t('ui.important_95132ba')}</strong> {t('ui.the_secret_key_will_only_be_shown_once_after_gen_594a299')}</p>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t border-border bg-sidebar px-6 py-5">
              <button type="button" onClick={() => void requestClose()} disabled={mutation.isPending} className="min-h-11 rounded-lg border border-border bg-transparent px-5 py-2.5 text-sm font-medium text-text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-cancel-1">{t('ui.cancel_a272158')}</button>
              <button type="submit" disabled={mutation.isPending} aria-busy={mutation.isPending} className="flex min-h-11 min-w-36 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50" data-testid="superadmin_platform_configuration_integrations-superadmin-integrations-generate-api-key-modal-key-modal-action4-1">
                {mutation.isPending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
                {mutation.isPending ? t('ui.generating') : t('ui.generate_key_8f55191')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
