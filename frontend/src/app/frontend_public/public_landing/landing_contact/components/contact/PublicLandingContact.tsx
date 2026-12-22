'use client';
// RESPONSIBILITY: Renders public contact details, RHF/Zod form states, backend-driven feedback, retry, and reset actions.
import { CheckCircle, LoaderCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';
import PublicLandingUnsavedChangesDialog from '@/app/frontend_public/public_landing/landing_contact/components/confirm_dialog/PublicLandingContactUnsavedChangesDialog';
import { usePublicLandingContactForm } from '@/app/frontend_public/public_landing/landing_contact/hooks/usePublicLandingContactForm';
import { LANDING_CONTACT_DETAILS } from '@/app/frontend_public/public_landing/landing_contact/constants/PublicLandingContactConstants';
import { usePublicLandingOnlineStatus } from '@/app/frontend_public/public_landing/landing_contact/hooks/usePublicLandingContactOnlineStatus';
import PublicLandingOfflineNotice from '@/app/frontend_public/public_landing/landing_contact/components/offline_notice/PublicLandingContactOfflineNotice';

/**
 * Presents public contact information and the module-owned contact request workflow.
 * @dependencies contact hook, contact-detail constants, connection-status hook, and next-intl.
 * @edge-cases Failed requests retain entered values; retry uses the same intent; offline state blocks submission without clearing the form.
 */
export default function PublicLandingContact() {
  const t = useTranslations('LANDING');
  const { form, navigationGuard, submit, retry, canRetry, startNewMessage, isSubmitting, isSuccess, errorMessage, successMessage } = usePublicLandingContactForm();
  const isOnline = usePublicLandingOnlineStatus();
  const watchedName = useWatch({ control: form.control, name: 'name' });
  const watchedEmail = useWatch({ control: form.control, name: 'email' });
  const watchedMessage = useWatch({ control: form.control, name: 'message' });

  return (
    <>
      <PublicLandingUnsavedChangesDialog open={navigationGuard.isConfirmOpen} onStay={navigationGuard.stay} onLeave={navigationGuard.leave} />
      <section id="contact" className="bg-page px-4 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <div className="mb-5 inline-block rounded-full border border-border bg-info-bg px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-info-text">{t('contact.eyebrow')}</div>
            <h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('contact.title')} <span className="landing-brand-text font-black">{t('contact.titleHighlight')}</span></h2>
          </div>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <h3 className="mb-6 text-2xl font-extrabold text-text-primary">{t('contact.introTitle')}</h3>
              <p className="mb-8 text-text-secondary">{t('contact.description')}</p>
              <div className="mb-8 space-y-6">
                {LANDING_CONTACT_DETAILS.map(({ icon: Icon, titleKey, text, href }) => (
                  <div key={titleKey} className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle"><Icon className="text-primary-text" size={18} strokeWidth={2} aria-hidden="true" /></div>
                    <div className="min-w-0">
                      <h4 className="text-lg font-extrabold text-text-primary">{t(titleKey)}</h4>
                      {href ? <a href={href} data-testid={`public_landing-contact-${titleKey.split('.').pop() ?? 'detail'}-link`} className="inline-flex min-h-11 items-center break-words rounded text-text-secondary motion-safe:transition-all motion-safe:duration-base hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{text}</a> : <p className="break-words text-text-secondary">{text ?? t('contact.details.unavailable')}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8 md:p-10">
              <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 h-0.5" />
              {!isOnline && !isSuccess ? <PublicLandingOfflineNotice /> : null}
              {isSuccess ? (
                <div className="flex flex-col items-center justify-center py-10 text-center motion-safe:transition-all motion-safe:duration-slow" data-testid="public_landing-contact-success-state">
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success-bg"><CheckCircle className="text-success-text" size={32} strokeWidth={2} aria-hidden="true" /></div>
                  <h3 className="mb-2 text-xl font-bold text-text-primary">{t('contact.confirmed')}</h3>
                  <p className="text-text-secondary">{successMessage}</p>
                  <button type="button" onClick={startNewMessage} data-testid="public_landing-contact-start-new" className="mt-6 min-h-11 cursor-pointer rounded-xl border border-border px-6 py-3 text-text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('contact.sendAnother')}</button>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-5" noValidate data-testid="public_landing-contact-form">
                  <div>
                    <label htmlFor="landing-contact-name" className="mb-2 block text-sm font-semibold text-text-secondary">{t('contact.name')} <span className="text-danger-text" aria-hidden="true">{t('shared.required')}</span></label>
                    <div className="relative">
                      <input id="landing-contact-name" type="text" autoComplete="name" maxLength={120} required disabled={isSubmitting} {...form.register('name')} data-testid="public_landing-contact-name-input" className="min-h-11 w-full rounded-md border border-border-input bg-input px-4 py-3 pe-12 text-text-primary placeholder:text-text-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={Boolean(form.formState.errors.name)} aria-describedby={form.formState.errors.name ? 'landing-contact-name-error' : undefined} />
                      {watchedName && !form.formState.errors.name ? <CheckCircle size={18} strokeWidth={2} className="absolute end-3 top-1/2 -translate-y-1/2 text-success-text" aria-hidden="true" /> : null}
                    </div>
                    {form.formState.errors.name ? <p id="landing-contact-name-error" role="alert" data-testid="public_landing-contact-name-error" className="mt-2 text-xs text-danger-text">{form.formState.errors.name.type === 'server' ? form.formState.errors.name.message : t(form.formState.errors.name.message ?? '')}</p> : null}
                  </div>
                  <div>
                    <label htmlFor="landing-contact-email" className="mb-2 block text-sm font-semibold text-text-secondary">{t('contact.email')} <span className="text-danger-text" aria-hidden="true">{t('shared.required')}</span></label>
                    <div className="relative">
                      <input id="landing-contact-email" type="email" autoComplete="email" maxLength={254} required disabled={isSubmitting} {...form.register('email')} data-testid="public_landing-contact-email-input" className="min-h-11 w-full rounded-md border border-border-input bg-input px-4 py-3 pe-12 text-text-primary placeholder:text-text-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={Boolean(form.formState.errors.email)} aria-describedby={form.formState.errors.email ? 'landing-contact-email-error' : undefined} />
                      {watchedEmail && !form.formState.errors.email ? <CheckCircle size={18} strokeWidth={2} className="absolute end-3 top-1/2 -translate-y-1/2 text-success-text" aria-hidden="true" /> : null}
                    </div>
                    {form.formState.errors.email ? <p id="landing-contact-email-error" role="alert" data-testid="public_landing-contact-email-error" className="mt-2 text-xs text-danger-text">{form.formState.errors.email.type === 'server' ? form.formState.errors.email.message : t(form.formState.errors.email.message ?? '')}</p> : null}
                  </div>
                  <div>
                    <label htmlFor="landing-contact-message" className="mb-2 block text-sm font-semibold text-text-secondary">{t('contact.message')} <span className="text-danger-text" aria-hidden="true">{t('shared.required')}</span></label>
                    <div className="relative">
                      <textarea id="landing-contact-message" rows={4} maxLength={2000} required disabled={isSubmitting} {...form.register('message')} data-testid="public_landing-contact-message-input" className="w-full resize-none rounded-md border border-border-input bg-input px-4 py-3 text-text-primary placeholder:text-text-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={Boolean(form.formState.errors.message)} aria-describedby={form.formState.errors.message ? 'landing-contact-message-error' : undefined} />
                      {watchedMessage && !form.formState.errors.message ? <CheckCircle size={18} strokeWidth={2} className="absolute end-3 top-3 text-success-text" aria-hidden="true" /> : null}
                    </div>
                    {form.formState.errors.message ? <p id="landing-contact-message-error" role="alert" data-testid="public_landing-contact-message-error" className="mt-2 text-xs text-danger-text">{form.formState.errors.message.type === 'server' ? form.formState.errors.message.message : t(form.formState.errors.message.message ?? '')}</p> : null}
                  </div>

                  {errorMessage ? <div role="alert" data-testid="public_landing-contact-api-error" className="rounded-xl border border-border bg-danger-bg px-4 py-3 text-sm text-danger-text"><p className="font-semibold">{t('contact.errorTitle')}</p><p className="mt-1">{errorMessage}</p><button type="button" onClick={retry} disabled={isSubmitting || !isOnline || !canRetry} data-testid="public_landing-contact-retry" className="mt-3 min-h-11 cursor-pointer rounded-lg border border-border px-4 py-2 text-danger-text motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('contact.retry')}</button></div> : null}
                  <button type="submit" disabled={isSubmitting || !isOnline} aria-disabled={isSubmitting || !isOnline} data-testid="public_landing-contact-submit" className="landing-hero-primary-cta flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl py-3.5 font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"><span className="inline-flex min-w-40 items-center justify-center gap-2">{isSubmitting ? <><LoaderCircle size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t('contact.sending')}</> : t('contact.submit')}</span></button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
