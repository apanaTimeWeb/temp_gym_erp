"use client";
import type { TrainerProfilePersonalViewProps } from '../types/TrainerAccountAccountPersonalProfileAuxiliaryTypes';
// RESPONSIBILITY: Personal details form view for the Trainer Profile feature.
import { useTranslations } from 'next-intl';
import { Controller, useWatch } from 'react-hook-form';
import {
  Award,
  Check,
  CheckCircle2,
  Dumbbell,
  Globe,
  Landmark,
  Loader2,
  Lock,
  PhoneCall,
  RotateCcw,
  Save,
  Sparkles,
  UserCircle2,
} from 'lucide-react';

import { TRAINER_PROFILE_SPECIALIZATIONS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';

export default function TrainerProfilePersonalView({ profileForm, user, saveProfile, saveProfilePending }: TrainerProfilePersonalViewProps) {
  const t = useTranslations('TRAINER_PROFILE');

  const watchedName = useWatch({ control: profileForm.control, name: 'name' }) ?? '';
  const watchedPhone = useWatch({ control: profileForm.control, name: 'phone' }) ?? '';
  const watchedSpecs = useWatch({ control: profileForm.control, name: 'specialization' }) ?? [];
  const watchedBio = useWatch({ control: profileForm.control, name: 'bio' }) ?? '';
  const watchedBankName = useWatch({ control: profileForm.control, name: 'bankName' }) ?? '';
  const watchedAccountNumber = useWatch({ control: profileForm.control, name: 'accountNumber' }) ?? '';
  const watchedIfsc = useWatch({ control: profileForm.control, name: 'ifscCode' }) ?? '';
  const watchedUpi = useWatch({ control: profileForm.control, name: 'upiId' }) ?? '';

  const hasBasicInfo = Boolean(watchedName.trim()) && Boolean(watchedPhone.trim());
  const hasSpecs = watchedSpecs.length > 0;
  const hasBio = Boolean(watchedBio.trim());
  const hasPayoutReady =
    Boolean(watchedUpi.trim()) ||
    (Boolean(watchedBankName.trim()) && Boolean(watchedAccountNumber.trim()) && Boolean(watchedIfsc.trim()));

  const completedSteps = [hasBasicInfo, hasSpecs, hasBio, hasPayoutReady].filter(Boolean).length;
  const completionPct = Math.round((completedSteps / 4) * 100);

  return (
    <form
      onSubmit={profileForm.handleSubmit((values) => saveProfile(values))}
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      data-testid="trainer_profile-trainerprofilemain-form_3"
    >
      {/* Left Rail: Readiness & Coaching Snapshot */}
      <aside className="xl:col-span-4 space-y-6 xl:sticky xl:top-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">Profile Readiness</p>
              <p className="text-2xl font-extrabold text-text-primary mt-0.5 tabular-nums">{completionPct}%</p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                completionPct === 100
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                  : 'border-amber-500/35 bg-amber-500/12 text-amber-600 dark:text-amber-300'
              }`}
            >
              {completedSteps}/4 Complete
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-input overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {[
              { label: 'Contact information', done: hasBasicInfo },
              { label: 'Coaching specializations', done: hasSpecs },
              { label: 'Trainer bio & summary', done: hasBio },
              { label: 'Bank or UPI payout method', done: hasPayoutReady },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between text-xs rounded-xl border border-border bg-input/50 px-3 py-2">
                <span className={item.done ? 'text-text-primary font-medium' : 'text-secondary'}>{item.label}</span>
                {item.done ? (
                  <CheckCircle2 size={15} className="text-emerald-500 shrink-0" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-400/50 shrink-0" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Sparkles size={15} className="text-cyan-500" aria-hidden="true" />
              Active Focus Areas
            </h2>
            <span className="text-xs font-semibold text-secondary">{watchedSpecs.length}/10</span>
          </div>
          {watchedSpecs.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {watchedSpecs.map((spec) => {
                const match = TRAINER_PROFILE_SPECIALIZATIONS.find((item) => item.value === spec);
                return (
                  <span
                    key={spec}
                    className="inline-flex items-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-600 dark:text-cyan-300"
                  >
                    {match ? t(match.labelKey) : spec}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-secondary">Select your specializations on the right to showcase your expertise to gym members.</p>
          )}
        </section>

        {(user.certifications?.length || user.languagesSpoken?.length || user.emergencyContact) && (
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-text-primary">Credentials &amp; Additional Info</h2>

            {user.certifications && user.certifications.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                  <Award size={13} className="text-amber-500" aria-hidden="true" />
                  Certifications
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {user.certifications.map((cert) => (
                    <span key={cert} className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs font-medium text-text-primary">
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user.languagesSpoken && user.languagesSpoken.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                  <Globe size={13} className="text-sky-500" aria-hidden="true" />
                  Languages Spoken
                </p>
                <p className="text-xs text-text-primary">{user.languagesSpoken.join(', ')}</p>
              </div>
            )}

            {user.emergencyContact && (
              <div className="space-y-1 rounded-xl border border-border bg-input/60 p-3">
                <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                  <PhoneCall size={13} className="text-rose-500" aria-hidden="true" />
                  Emergency Contact
                </p>
                <p className="text-xs font-semibold text-text-primary">{user.emergencyContact.name} ({user.emergencyContact.relation})</p>
                <p className="text-xs text-secondary font-mono">{user.emergencyContact.phone}</p>
              </div>
            )}
          </section>
        )}
      </aside>

      {/* Right Main Column: Editable Sections */}
      <div className="xl:col-span-8 space-y-6">
        {/* Section 1: Basic Identity */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start gap-3 border-b border-border pb-4">
            <div className="h-10 w-10 rounded-xl border border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
              <UserCircle2 size={20} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">{t('TEXT_PERSONAL_INFORMATION')}</h2>
              <p className="text-xs text-secondary mt-0.5">Manage your display identity, verified account email, and coaching contact number.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trainer-profile-name" className="block text-sm font-medium text-secondary mb-1.5">{t('TEXT_FULL_NAME')}</label>
              <input
                id="trainer-profile-name"
                {...profileForm.register('name')}
                aria-invalid={Boolean(profileForm.formState.errors.name)}
                aria-describedby={profileForm.formState.errors.name ? 'trainer-profile-name-error' : undefined}
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-trainerprofilemain-input_4"
              />
              {profileForm.formState.errors.name && (
                <p className="text-xs text-danger mt-1" id="trainer-profile-name-error" data-testid="trainer_profile-main-name_error">
                  {t(profileForm.formState.errors.name.message ?? 'TEXT_VALIDATION_ERROR')}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="trainer-profile-email" className="block text-sm font-medium text-secondary">{t('TEXT_EMAIL_ADDRESS')}</label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary">
                  <Lock size={11} aria-hidden="true" />
                  Managed
                </span>
              </div>
              <input
                id="trainer-profile-email"
                value={user.email}
                readOnly
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-secondary text-sm cursor-not-allowed opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-trainerprofilemain-input_5"
              />
            </div>

            <div>
              <label htmlFor="trainer-profile-phone" className="block text-sm font-medium text-secondary mb-1.5">{t('TEXT_PHONE_NUMBER')}</label>
              <input
                id="trainer-profile-phone"
                {...profileForm.register('phone')}
                aria-invalid={Boolean(profileForm.formState.errors.phone)}
                aria-describedby={profileForm.formState.errors.phone ? 'trainer-profile-phone-error' : undefined}
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-trainerprofilemain-input_6"
              />
              {profileForm.formState.errors.phone && (
                <p className="text-xs text-danger mt-1" id="trainer-profile-phone-error" data-testid="trainer_profile-main-phone_error">
                  {t(profileForm.formState.errors.phone.message ?? 'TEXT_VALIDATION_ERROR')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-profile-experience" className="block text-sm font-medium text-secondary mb-1.5">Experience (Years)</label>
              <input
                id="trainer-profile-experience"
                type="number"
                min="0"
                max="50"
                {...profileForm.register('experienceYears', { valueAsNumber: true })}
                placeholder="e.g. 5"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-trainerprofilemain-input-experience"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Coaching Expertise & Bio */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl border border-cyan-500/30 bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                <Dumbbell size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-text-primary">Coaching Profile &amp; Specializations</h2>
                <p className="text-xs text-secondary mt-0.5">Highlight your core training disciplines and member-facing coaching bio.</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-border bg-input px-2.5 py-1 text-xs font-semibold text-secondary">
              {watchedSpecs.length}/10 selected
            </span>
          </div>

          <Controller
            control={profileForm.control}
            name="specialization"
            render={({ field }) => (
              <div>
                <span className="block text-sm font-medium text-secondary mb-2.5">{t('TEXT_SPECIALIZATION')}</span>
                <div className="flex flex-wrap gap-2">
                  {TRAINER_PROFILE_SPECIALIZATIONS.map((item) => {
                    const selected = field.value.includes(item.value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => field.onChange(selected ? field.value.filter((value) => value !== item.value) : [...field.value, item.value])}
                        className={`min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 ${
                          selected
                            ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 shadow-sm'
                            : 'bg-input text-secondary border-border hover:bg-surface-hover hover:text-text-primary'
                        }`}
                        data-testid={`trainer_profile-profile-specialization-${item.value}`}
                      >
                        {selected && <Check size={13} strokeWidth={2.5} aria-hidden="true" />}
                        {t(item.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="trainer-profile-bio" className="block text-sm font-medium text-secondary">Professional Bio</label>
              <span className="text-xs text-secondary tabular-nums">{watchedBio.length}/500</span>
            </div>
            <textarea
              id="trainer-profile-bio"
              rows={3}
              {...profileForm.register('bio')}
              placeholder="Brief summary of fitness philosophy, coaching experience, and accomplishments..."
              className="w-full px-4 py-3 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-y"
              data-testid="trainer_profile-trainerprofilemain-input-bio"
            />
          </div>
        </section>

        {/* Section 3: Banking & Payout Settings */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Landmark size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-text-primary">Banking &amp; Payout Details</h2>
                <p className="text-xs text-secondary mt-0.5">
                  Configure your bank account and UPI details for receiving monthly payroll and personal training commissions.
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                hasPayoutReady
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                  : 'border-border bg-input text-secondary'
              }`}
            >
              {hasPayoutReady ? 'Payout Ready' : 'Setup Pending'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trainer-payout-holder" className="block text-sm font-medium text-secondary mb-1.5">Account Holder Name</label>
              <input
                id="trainer-payout-holder"
                {...profileForm.register('accountHolderName')}
                placeholder="e.g. John Doe"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-payout-holder"
              />
            </div>

            <div>
              <label htmlFor="trainer-payout-bank" className="block text-sm font-medium text-secondary mb-1.5">Bank Name</label>
              <input
                id="trainer-payout-bank"
                {...profileForm.register('bankName')}
                placeholder="e.g. HDFC Bank, SBI, ICICI"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-payout-bank"
              />
            </div>

            <div>
              <label htmlFor="trainer-payout-account" className="block text-sm font-medium text-secondary mb-1.5">Account Number</label>
              <input
                id="trainer-payout-account"
                {...profileForm.register('accountNumber')}
                placeholder="e.g. 50100234567890"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono"
                data-testid="trainer_profile-payout-account"
              />
            </div>

            <div>
              <label htmlFor="trainer-payout-ifsc" className="block text-sm font-medium text-secondary mb-1.5">IFSC Code</label>
              <input
                id="trainer-payout-ifsc"
                {...profileForm.register('ifscCode')}
                placeholder="e.g. HDFC0001234"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring uppercase font-mono"
                data-testid="trainer_profile-payout-ifsc"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="trainer-payout-upi" className="block text-sm font-medium text-secondary mb-1.5">UPI ID (Instant Transfers)</label>
              <input
                id="trainer-payout-upi"
                {...profileForm.register('upiId')}
                placeholder="e.g. trainer@oksbi / trainer@okhdfcbank"
                className="h-11 min-h-11 w-full px-4 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono"
                data-testid="trainer_profile-payout-upi"
              />
            </div>
          </div>
        </section>

        {/* Action Bar */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:px-6 shadow-card flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-secondary">
            {profileForm.formState.isDirty
              ? 'You have unsaved profile edits ready to submit.'
              : 'All profile and payout fields are up to date.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => profileForm.reset()}
              disabled={!profileForm.formState.isDirty || saveProfilePending}
              data-testid="trainer_profile-reset-button"
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 border border-border bg-input text-secondary hover:text-text-primary hover:bg-surface-hover text-sm font-semibold rounded-xl disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer transition-colors"
            >
              <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              disabled={saveProfilePending}
              className="h-11 min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-5 bg-primary text-on-primary text-sm font-semibold rounded-xl hover:opacity-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer transition-all"
              data-testid="trainer_profile-trainerprofilemain-button_8"
            >
              {saveProfilePending ? (
                <>
                  <Loader2 size={17} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_SAVING')}</span>
                </>
              ) : (
                <>
                  <Save size={17} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_SAVE_CHANGES')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export type { TrainerProfilePersonalViewProps } from '../types/TrainerAccountAccountPersonalProfileAuxiliaryTypes';
