'use client';
// RESPONSIBILITY: Renders PublicLanding footer navigation, official social destinations, and newsletter mail-client handoff.
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PUBLIC_LANDING_EXPERIENCE_ROUTES } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';
import { LANDING_FOOTER_PROGRAM_LINKS, LANDING_FOOTER_QUICK_LINKS, LANDING_LOGO_ASSET, LANDING_SOCIAL_LINKS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingNavigationConstants';
import { usePublicLandingNewsletter } from '@/app/frontend_public/public_landing/landing_experience/hooks/usePublicLandingNewsletter';

/**
 * Renders footer navigation, official social destinations, and newsletter mail-client handoff.
 * @dependencies PublicLanding URL/navigation constants, usePublicLandingNewsletter, next-intl.
 * @edge-case Newsletter failure remains local to the input and does not fabricate backend subscription success.
 */
export default function PublicLandingFooter() {
  const t = useTranslations('LANDING');
  const newsletter = usePublicLandingNewsletter();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="landing-print-footer border-t border-border bg-header-translucent px-4 pb-10 pt-20 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <div className="landing-logo-glow h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-card">
                <Image src={LANDING_LOGO_ASSET} alt={t('brand.name')} width={36} height={36} sizes="36px" className="h-full w-full object-cover" />
              </div>
              <span className="text-2xl font-black tracking-tight text-text-primary">
                {t('brand.name') === 'GymSmart' ? (
                  <>Gym<span className="landing-brand-text font-black">Smart</span></>
                ) : (
                  t('brand.name')
                )}
              </span>
            </div>
            <p className="mb-6 text-sm leading-relaxed text-text-secondary">{t('brand.footerDescription')}</p>
            <nav className="flex flex-wrap gap-3" aria-label={t('footer.socialLinks')}>
              {LANDING_SOCIAL_LINKS.map(({ labelKey, href, icon: Icon, className }) => {
                const label = t(labelKey);
                const baseLinkClass = 'flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card';
                return href ? (
                  <a key={labelKey} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} data-testid={`public_landing-footer-social-${labelKey.split('.').pop() ?? 'item'}`} className={`${baseLinkClass} ${className} motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:border-border-focus hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}><Icon size={18} strokeWidth={2} aria-hidden="true" /></a>
                ) : (
                  <span key={labelKey} role="img" aria-label={`${label}: ${t('footer.socialUnavailable')}`} title={t('footer.socialUnavailable')} data-testid={`public_landing-footer-social-${labelKey.split('.').pop() ?? 'item'}-unconfigured`} className={`${baseLinkClass} cursor-not-allowed text-disabled`}><Icon size={18} strokeWidth={2} aria-hidden="true" /></span>
                );
              })}
            </nav>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-extrabold uppercase tracking-wider text-text-primary">{t('footer.quickLinksTitle')}</h4>
            <ul className="space-y-3">{LANDING_FOOTER_QUICK_LINKS.map(({ labelKey, href }) => <li key={labelKey}><Link href={href} data-testid={`public_landing-footer-link-${labelKey.split('.').pop() ?? 'item'}`} className="inline-flex min-h-11 items-center rounded text-sm font-medium text-text-secondary motion-safe:transition-all motion-safe:duration-base hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t(labelKey)}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-extrabold uppercase tracking-wider text-text-primary">{t('footer.programsTitle')}</h4>
            <ul className="space-y-3">{LANDING_FOOTER_PROGRAM_LINKS.map(({ labelKey, href }) => <li key={labelKey}><Link href={href} data-testid={`public_landing-footer-program-${labelKey.split('.').pop() ?? 'item'}`} className="inline-flex min-h-11 items-center rounded text-sm text-text-secondary motion-safe:transition-all motion-safe:duration-base hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t(labelKey)}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-extrabold uppercase tracking-wider text-text-primary">{t('footer.newsletterTitle')}</h4>
            <p className="mb-4 text-sm text-text-secondary">{t('footer.newsletterDescription')}</p>
            <form noValidate onSubmit={newsletter.handleSubmit} className="flex gap-1 rounded-xl border border-border-input bg-input p-1" data-testid="public_landing-footer-newsletter-form">
              <label htmlFor="landing-newsletter-email" className="sr-only">{t('footer.newsletterPlaceholder')}</label>
              <input id="landing-newsletter-email" type="email" autoComplete="email" maxLength={254} {...newsletter.form.register('email')} placeholder={t('footer.newsletterPlaceholder')} data-testid="public_landing-footer-newsletter-email" className="min-h-11 w-full min-w-0 rounded-lg bg-input px-3 text-sm text-text-primary placeholder:text-text-secondary motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50" aria-invalid={Boolean(newsletter.errorMessage)} aria-describedby={newsletter.errorMessage ? 'landing-newsletter-error' : undefined} required />
              <button type="submit" data-testid="public_landing-footer-newsletter-submit" className="landing-hero-primary-cta min-h-11 shrink-0 cursor-pointer rounded-lg px-4 py-2 text-sm font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('footer.newsletterRequest')}</button>
            </form>
            {newsletter.errorMessage && <p id="landing-newsletter-error" role="alert" data-testid="public_landing-footer-newsletter-error" className="mt-2 text-xs text-danger-text">{t(newsletter.errorMessage)}</p>}
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-sm text-text-secondary md:flex-row">
          <p>{t('brand.copyright', { year: currentYear })}</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href={PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.CONTACT} data-testid="public_landing-footer-contact-link" className="inline-flex min-h-11 items-center rounded motion-safe:transition-all motion-safe:duration-base hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('footer.contactUs')}</Link>
            <Link href={PUBLIC_LANDING_EXPERIENCE_ROUTES.ERP_LOGIN} data-testid="public_landing-footer-erp-link" className="flex min-h-11 items-center gap-1 rounded motion-safe:transition-all motion-safe:duration-base hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"><span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />{t('footer.erpPortal')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
