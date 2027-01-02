// RESPONSIBILITY: Renders ManagerMembershipLifecycleTabs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import CopyButton from '@/components/ui/CopyButton';

import ManagerMembershipLifecycleActionsPanel from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleActionsPanel';
import ManagerMembershipLifecycleGrid from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleGrid';
import ManagerMembershipLifecycleToolbar from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleToolbar';
import { useManagerMembershipLifecycleMembershipForms } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipForms';
import { getManagerMembershipLifecycleErrorMessage } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';
import { ManagerMembershipLifecycleMaskSensitiveData } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleFormatters';


// DATA FLOW: TanStack Query → ManagerMembershipLifecycleMembershipApi → React Hook Form → mutation → Query invalidation




function LifecycleFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="mt-1 text-xs text-danger-text font-medium">{message}</p>;
}

function OverviewErrorAlert({ message, retryLabel, onRetry, testId }: { message: string; retryLabel: string; onRetry: () => void; testId: string }) {
  return (
    <div role="alert" data-testid={testId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4">
      <p className="text-sm text-danger-text font-medium">{message}</p>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{retryLabel}</span>
      </button>
    </div>
  );
}

/** @description Renders the ManagerMembershipLifecycleTabs component for its owning Manager frontend boundary. @dependencies Data flow: TanStack Query → ManagerMembershipLifecycleMembershipApi → React Hook Form → mutation → Query invalidation. @edge-case Preserves error state. */
export default function ManagerMembershipLifecycleTabs() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');

  const { plans, activeTab, overview, isPending, isError, error, refetchOverview, activateForm, renewForm, freezeForm, memberOptions, planOptions, freezeMemberOptions, formatExpiry, submitActivate, submitRenew, submitFreeze, activateMutation, renewMutation, freezeMutation } = useManagerMembershipLifecycleMembershipForms();
  const isActivating = activateForm.formState.isSubmitting || activateMutation.isPending;
  const isRenewing = renewForm.formState.isSubmitting || renewMutation.isPending;
  const isFreezing = freezeForm.formState.isSubmitting || freezeMutation.isPending;
  const activateErrors = activateForm.formState.errors;
  const renewErrors = renewForm.formState.errors;
  const freezeErrors = freezeForm.formState.errors;

  return (
    <>

      {activeTab === 'MEMBERSHIP_ACTIVATE' && (
        <form id="manager-membership-tabpanel-MEMBERSHIP_ACTIVATE" role="tabpanel" aria-labelledby="manager-membership-tab-MEMBERSHIP_ACTIVATE" data-testid="manager_plans-managerplanstabs-form-1" noValidate onSubmit={submitActivate} className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-bold text-text-primary mb-4">{t("COPY_ACTIVATE_NEW_MEMBERSHIP")}</h3>
          <div className="space-y-4 max-w-md">
            <LifecycleFieldError id="manager-activate-root-error" message={activateErrors.root?.message} />
            <div>
              <span className="block text-sm font-medium mb-1">{t("COPY_SELECT_MEMBER_1")}</span>
              <Controller control={activateForm.control} name="memberId" render={({ field }) => <ManagerSearchableDropdown ariaLabel={t("COPY_SELECT_MEMBER_1")} dataTestId="manager_plans-managerplanstabs-managersearchabledropdown-1" options={memberOptions} value={String(field.value ?? '')} onChange={(value) => field.onChange(String(value))} placeholder={t("COPY_SELECT_MEMBER_2")} data-testid="manager_plans-managerplanstabs-searchable-dropdown-1" />} />
              <LifecycleFieldError id="manager-activate-member-error" message={activateErrors.memberId?.message} />
            </div>
            <div>
              <span className="block text-sm font-medium mb-1">{t("COPY_SELECT_PLAN_2")}</span>
              <Controller control={activateForm.control} name="planId" render={({ field }) => <ManagerSearchableDropdown ariaLabel={t("COPY_SELECT_PLAN_2")} dataTestId="manager_plans-managerplanstabs-managersearchabledropdown-2" options={planOptions} value={String(field.value ?? '')} onChange={(value) => field.onChange(String(value))} placeholder={t("COPY_SELECT_PLAN_1")} data-testid="manager_plans-managerplanstabs-searchable-dropdown-2" />} />
              <LifecycleFieldError id="manager-activate-plan-error" message={activateErrors.planId?.message} />
            </div>
            <div>
              <label htmlFor="manager-plan-start-date" className="block text-sm font-medium mb-1">{t("COPY_START_DATE")}</label>
              <input data-testid="manager_plans-manager-plans-main-manager-plan-start-date" id="manager-plan-start-date" type="date" aria-invalid={Boolean(activateErrors.startDate)} aria-describedby={activateErrors.startDate ? 'manager-activate-date-error' : undefined} {...activateForm.register('startDate')} className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
              <LifecycleFieldError id="manager-activate-date-error" message={activateErrors.startDate?.message} />
            </div>
            <div>
              <label htmlFor="manager-plan-activate-coupon" className="block text-sm font-medium mb-1">{t("COPY_COUPON_CODE_OPTIONAL")}</label>
              <input data-testid="manager_plans-activate-coupon" id="manager-plan-activate-coupon" type="text" maxLength={40} placeholder={t("COPY_COUPON_CODE_PLACEHOLDER")} aria-invalid={Boolean(activateErrors.couponCode)} aria-describedby={activateErrors.couponCode ? 'manager-activate-coupon-error' : undefined} {...activateForm.register('couponCode')} className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm uppercase text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
              <LifecycleFieldError id="manager-activate-coupon-error" message={activateErrors.couponCode?.message} />
            </div>
            <button data-testid="manager_plans-manager-plans-main-button-submit-1" type="submit" disabled={isActivating} aria-busy={isActivating} className="min-h-11 min-w-32 w-full py-2 bg-primary-subtle text-primary-text font-semibold rounded-lg disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:bg-primary hover:text-on-primary">{isActivating ? t('COPY_ACTIVATING') : t('CONFIRM_MEMBERSHIP_ACTIVATE')}</button>
          </div>
        </form>
      )}

      {activeTab === 'MEMBERSHIP_RENEW' && (
        <div id="manager-membership-tabpanel-MEMBERSHIP_RENEW" role="tabpanel" aria-labelledby="manager-membership-tab-MEMBERSHIP_RENEW" className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="text-lg font-bold text-text-primary mb-4">{t("COPY_RENEW_MEMBERSHIPS")}</h3>
          {isPending ? (
            <div role="status" aria-busy="true" className="h-24 motion-safe:animate-pulse bg-input rounded-xl" aria-label={t("COPY_LOADING_RENEWALS")} />
          ) : isError ? (
            <OverviewErrorAlert testId="manager_plans-renew-overview-error" message={getManagerMembershipLifecycleErrorMessage(error, t('TEXT_GENERIC_ERROR'))} retryLabel={t('COPY_RETRY')} onRetry={() => { void refetchOverview(); }} />
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <div role="region" tabIndex={0} aria-label={t("COPY_RENEW_MEMBERSHIPS")} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <ManagerInfrastructureResponsiveTable labels={[t('COPY_MEMBER_NAME_1'), t('COPY_CURRENT_PLAN'), t('COPY_EXPIRY_DATE'), t('COPY_ACTION')]}>
                  <table className="w-full text-start border-collapse">
                    <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                      <tr>
                        <th scope="col" className="sticky start-0 z-10 bg-surface-highlight border-e border-border py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_MEMBER_NAME_1")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_CURRENT_PLAN")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_EXPIRY_DATE")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap text-end">{t("COPY_ACTION")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(overview?.renewalCandidates ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-sm text-text-secondary">
                            {t('COPY_NO_RENEWAL_CANDIDATES')}
                          </td>
                        </tr>
                      ) : (
                        (overview?.renewalCandidates ?? []).map((member, mapIndex) => (
                          <tr key={member.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                            <td className="sticky start-0 z-10 bg-card border-e border-border py-3 px-4 text-sm text-text-primary whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span>{member.name}</span>
                                <CopyButton value={member.name} />
                              </div>
                            </td>
                            <td className="py-3 px-4 text-sm text-text-secondary whitespace-nowrap">{member.planName}</td>
                            <td className="py-3 px-4 text-sm text-danger-text font-medium whitespace-nowrap">{formatExpiry(member.expiryDate)}</td>
                            <td className="py-3 px-4 text-end whitespace-nowrap">
                              <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 px-3 py-1.5 text-xs font-semibold bg-primary-subtle text-primary-text rounded-lg cursor-pointer motion-safe:transition-colors motion-safe:active:scale-95 hover:bg-primary hover:text-on-primary" data-testid={`manager_plans-plans-managerplanstabs-button-member-name-${mapIndex}`} type="button" onClick={() => renewForm.setValue('memberId', member.id)}>{t("COPY_RENEW_NOW")}</button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </ManagerInfrastructureResponsiveTable>
              </div>
              <form aria-label={t("COPY_RENEW_MEMBERSHIPS")} data-testid="manager_plans-managerplanstabs-form-2" noValidate onSubmit={submitRenew} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 border-t border-border bg-card max-w-xl">
                {renewErrors.root?.message && <div className="sm:col-span-2"><LifecycleFieldError id="manager-renew-root-error" message={renewErrors.root.message} /></div>}
                <div>
                  <Controller control={renewForm.control} name="memberId" render={({ field }) => <ManagerSearchableDropdown dataTestId="manager_plans-managerplanstabs-managersearchabledropdown-3" options={memberOptions} value={String(field.value ?? '')} onChange={(value) => field.onChange(String(value))} placeholder={t("COPY_MEMBER")} data-testid="manager_plans-managerplanstabs-searchable-dropdown-3" />} />
                  <LifecycleFieldError id="manager-renew-member-error" message={renewErrors.memberId?.message} />
                </div>
                <div>
                  <Controller control={renewForm.control} name="planId" render={({ field }) => <ManagerSearchableDropdown dataTestId="manager_plans-managerplanstabs-managersearchabledropdown-4" options={planOptions} value={String(field.value ?? '')} onChange={(value) => field.onChange(String(value))} placeholder={t("COPY_PLAN_1")} data-testid="manager_plans-managerplanstabs-searchable-dropdown-4" />} />
                  <LifecycleFieldError id="manager-renew-plan-error" message={renewErrors.planId?.message} />
                </div>
                <div>
                  <input data-testid="manager_plans-manager-plans-main-input-date-1" type="date" aria-label={t("COPY_NEW_EXPIRY_DATE")} aria-invalid={Boolean(renewErrors.newExpiryDate)} aria-describedby={renewErrors.newExpiryDate ? 'manager-renew-date-error' : undefined} {...renewForm.register('newExpiryDate')} className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
                  <LifecycleFieldError id="manager-renew-date-error" message={renewErrors.newExpiryDate?.message} />
                </div>
                <div>
                  <input data-testid="manager_plans-renew-coupon" type="text" maxLength={40} aria-label={t("COPY_COUPON_CODE_OPTIONAL")} placeholder={t("COPY_COUPON_CODE_OPTIONAL")} aria-invalid={Boolean(renewErrors.couponCode)} aria-describedby={renewErrors.couponCode ? 'manager-renew-coupon-error' : undefined} {...renewForm.register('couponCode')} className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm uppercase text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
                  <LifecycleFieldError id="manager-renew-coupon-error" message={renewErrors.couponCode?.message} />
                </div>
                <button data-testid="manager_plans-manager-plans-main-button-submit-2" type="submit" disabled={isRenewing} aria-busy={isRenewing} className="min-h-11 min-w-32 bg-primary-subtle text-primary-text rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:bg-primary hover:text-on-primary">{isRenewing ? t('COPY_RENEWING') : t('COPY_SUBMIT_RENEWAL')}</button>
              </form>
            </div>
          )}
        </div>
      )}

      {activeTab === 'MEMBERSHIP_FREEZE' && (
        <div id="manager-membership-tabpanel-MEMBERSHIP_FREEZE" role="tabpanel" aria-labelledby="manager-membership-tab-MEMBERSHIP_FREEZE">
          <form aria-label={t("COPY_FREEZE_MEMBERSHIP")} data-testid="manager_plans-managerplanstabs-form-3" noValidate onSubmit={submitFreeze} className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-card">
            <h3 className="text-lg font-bold text-text-primary mb-4">{t("COPY_FREEZE_MEMBERSHIP")}</h3>
            <div className="space-y-4 max-w-md">
              <LifecycleFieldError id="manager-freeze-root-error" message={freezeErrors.root?.message} />
              <div>
                <Controller control={freezeForm.control} name="memberId" render={({ field }) => <ManagerSearchableDropdown dataTestId="manager_plans-managerplanstabs-managersearchabledropdown-5" options={freezeMemberOptions} value={String(field.value ?? '')} onChange={(value) => field.onChange(String(value))} placeholder={t("COPY_SELECT_ACTIVE_MEMBER")} data-testid="manager_plans-managerplanstabs-searchable-dropdown-5" />} />
                <LifecycleFieldError id="manager-freeze-member-error" message={freezeErrors.memberId?.message} />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <input data-testid="manager_plans-manager-plans-main-input-date-2" aria-label={t("COPY_FREEZE")} type="date" aria-invalid={Boolean(freezeErrors.freezeFrom)} aria-describedby={freezeErrors.freezeFrom ? 'manager-freeze-from-error' : undefined} {...freezeForm.register('freezeFrom')} className="w-full min-h-11 bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
                  <LifecycleFieldError id="manager-freeze-from-error" message={freezeErrors.freezeFrom?.message} />
                </div>
                <div className="flex-1">
                  <input data-testid="manager_plans-manager-plans-main-input-date-3" aria-label={t("COPY_FREEZE_UNTIL")} type="date" aria-invalid={Boolean(freezeErrors.freezeUntil)} aria-describedby={freezeErrors.freezeUntil ? 'manager-freeze-until-error' : undefined} {...freezeForm.register('freezeUntil')} className="w-full min-h-11 bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />
                  <LifecycleFieldError id="manager-freeze-until-error" message={freezeErrors.freezeUntil?.message} />
                </div>
              </div>
              <button data-testid="manager_plans-manager-plans-main-button-submit-3" type="submit" disabled={isFreezing} aria-busy={isFreezing} className="min-w-32 min-h-11 w-full py-2.5 bg-info text-on-info font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:opacity-90">{isFreezing ? t('COPY_APPLYING') : t('CONFIRM_MEMBERSHIP_FREEZE')}</button>
            </div>
          </form>
          <ManagerMembershipLifecycleActionsPanel overview={overview} />
        </div>
      )}

      {activeTab === 'EXPIRY_CHECK' && (
        <div id="manager-membership-tabpanel-EXPIRY_CHECK" role="tabpanel" aria-labelledby="manager-membership-tab-EXPIRY_CHECK" className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="text-lg font-bold text-text-primary mb-4">{t("COPY_EXPIRING_MEMBERSHIPS")}</h3>
          {isPending ? (
            <div role="status" aria-busy="true" className="h-24 motion-safe:animate-pulse bg-input rounded-xl" aria-label={t("COPY_LOADING_EXPIRY_DATA")} />
          ) : isError ? (
            <OverviewErrorAlert testId="manager_plans-expiry-overview-error" message={getManagerMembershipLifecycleErrorMessage(error, t('TEXT_GENERIC_ERROR'))} retryLabel={t('COPY_RETRY')} onRetry={() => { void refetchOverview(); }} />
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <div role="region" tabIndex={0} aria-label={t("COPY_EXPIRING_MEMBERSHIPS")} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={[t('COPY_MEMBER_NAME_2'), t('COPY_PHONE'), t('COPY_PLAN_2'), t('COPY_EXPIRES')]}>
                  <table className="w-full text-start border-collapse">
                    <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                      <tr>
                        <th scope="col" className="sticky start-0 z-10 bg-surface-highlight border-e border-border py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_MEMBER_NAME_2")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_PHONE")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_PLAN_2")}</th>
                        <th scope="col" className="py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">{t("COPY_EXPIRES")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(overview?.memberOptions ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-sm text-text-secondary">
                            {t('COPY_NO_EXPIRING_MEMBERSHIPS')}
                          </td>
                        </tr>
                      ) : (
                        (overview?.memberOptions ?? []).map(member => (
                          <tr key={member.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                            <td className="sticky start-0 z-10 bg-card border-e border-border py-3 px-4 text-sm text-text-primary whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span>{member.name}</span>
                                <CopyButton value={member.name} />
                              </div>
                            </td>
                            <td className="py-3 px-4 text-sm text-text-secondary whitespace-nowrap">{ManagerMembershipLifecycleMaskSensitiveData(member.phone, 'phone')}</td>
                            <td className="py-3 px-4 text-sm text-text-secondary whitespace-nowrap">{member.planName}</td>
                            <td className="py-3 px-4 text-sm text-danger-text font-medium whitespace-nowrap">{formatExpiry(member.expiryDate)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </ManagerInfrastructureResponsiveTable>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'VIEW_PLANS' && (
        <>
          <div id="manager-membership-tabpanel-VIEW_PLANS" role="tabpanel" aria-labelledby="manager-membership-tab-VIEW_PLANS" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {[
              { label: t("COPY_TOTAL_PLANS"), value: plans.length, colorClass: 'text-warning-text', borderClass: 'border-border' },
              { label: t("COPY_ACTIVE_PLANS"), value: plans.filter((p) => p.isActive).length, colorClass: 'text-success-text', borderClass: 'border-border' },
              { label: t("COPY_INACTIVE_PLANS"), value: plans.filter((p) => !p.isActive).length, colorClass: 'text-danger-text', borderClass: 'border-border' },
            ].map((stat) => (
              <div key={stat.label} className={`bg-card ${stat.borderClass} border rounded-2xl p-5 shadow-card flex items-center gap-4 motion-safe:transition-shadow motion-safe:hover:-translate-y-0.5`}>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{stat.label}</p>
                <p className={`text-kpi font-extrabold tabular-nums ms-auto ${stat.colorClass}`}>{stat.value}</p>
              </div>
            ))}
          </div>
          <ManagerMembershipLifecycleToolbar />
          <ManagerMembershipLifecycleGrid />
        </>
      )}
    </>
  );
}
