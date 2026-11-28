'use client';
// RESPONSIBILITY: Renders public Landing navigation, canonical anchors, login destinations, theme control, and accessible mobile drawer.
import Image from 'next/image';
import Link from 'next/link';
import { LogIn, Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslations } from 'next-intl';
import { PublicLandingUrlConfig } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';
import { LANDING_MOBILE_NAVIGATION_LINKS, LANDING_NAVIGATION_LINKS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingNavigationConstants';
import { usePublicLandingNavbar } from '@/app/frontend_public/public_landing/landing_experience/hooks/usePublicLandingNavbar';

const PUBLIC_LANDING_NAVBAR_LINK_CLASS = 'whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-semibold text-text-primary/85 motion-safe:transition-all motion-safe:duration-base hover:bg-primary-subtle hover:text-primary dark:text-slate-200 dark:hover:bg-white/[0.08] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page lg:px-3.5';

/**
 * Presents the PublicLanding navigation surface and delegates drawer state to its hook.
 * @dependencies ThemeToggle global primitive, PublicLanding navigation constants, URL config, and next-intl.
 * @edge-cases Mobile users must have visible controls without hover; the drawer traps focus and restores it to the trigger.
 */
/**
 * PublicLandingNavbar owns the presentation for its documented PublicLanding section and consumes only module-owned configuration or approved infrastructure.
 * @dependencies PublicLanding translations/configuration and approved global UI primitives where imported.
 * @edge-case The section must remain usable with localized text, narrow viewports, and reduced-motion preferences.
 */
export default function PublicLandingNavbar() {
  const t = useTranslations('LANDING');
  const { menuOpen, scrolled, menuPanelRef, menuTriggerRef, handleCloseMenu, handleToggleMenu, handleMenuKeyDown } = usePublicLandingNavbar();
  const links = menuOpen ? LANDING_MOBILE_NAVIGATION_LINKS : LANDING_NAVIGATION_LINKS;

  return (
    <>
      <header className={`landing-print-header fixed inset-x-0 top-0 z-30 border-b border-border/80 bg-header/95 backdrop-blur-2xl motion-safe:transition-all motion-safe:duration-base dark:border-white/10 dark:bg-gradient-to-r dark:from-[#080D1A]/95 dark:via-[#0F172B]/95 dark:to-[#080D1A]/95 ${scrolled ? 'shadow-card' : ''}`}>
        <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] opacity-70" />
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={PublicLandingUrlConfig.ANCHORS.HOME} data-testid="public_landing-navbar-brand" className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page">
            <div className="landing-logo-glow h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-card">
              <Image src={PublicLandingUrlConfig.ASSETS.LOGO} alt={t('brand.name')} width={40} height={40} priority className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-lg font-extrabold tracking-tight text-text-primary">
                {t('brand.name') === 'GymSmart' ? (
                  <>Gym<span className="landing-brand-text font-black">Smart</span></>
                ) : (
                  t('brand.name')
                )}
              </span>
              <span className="-mt-0.5 block truncate text-[10px] font-bold uppercase tracking-[0.14em] text-primary">{t('brand.tagline')}</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-2xl border border-border/80 bg-card/85 p-1.5 shadow-card backdrop-blur-md dark:border-white/10 dark:bg-[#0D1628]/90 md:flex" aria-label={t('shared.navigationMenu')}>
            {LANDING_NAVIGATION_LINKS.map(({ labelKey, href }) => (
              <Link key={labelKey} href={href} data-testid={`public_landing-navbar-${labelKey.split('.').pop() ?? 'item'}`} className={PUBLIC_LANDING_NAVBAR_LINK_CLASS}>
                {t(labelKey)}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <span data-testid="public_landing-navbar-theme-toggle"><ThemeToggle /></span>
            <Link href={PublicLandingUrlConfig.PAGES.ERP_LOGIN} data-testid="public_landing-navbar-erp-login" className="landing-hero-primary-cta inline-flex min-h-10 items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page">
              <LogIn size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{t('footer.erpPortal')}</span>
            </Link>
          </div>

          <button
            ref={menuTriggerRef}
            type="button"
            onClick={handleToggleMenu}
            aria-label={menuOpen ? t('navigation.closeMenu') : t('navigation.openMenu')}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            aria-controls="landing-mobile-navigation"
            data-testid="public_landing-navbar-menu-toggle"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-orange-500/35 bg-primary-subtle/50 text-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page md:hidden"
          >
            {menuOpen ? <X size={18} strokeWidth={2} aria-hidden="true" /> : <Menu size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div
          className="landing-mobile-menu-backdrop fixed inset-0 z-30 md:hidden"
          data-testid="public_landing-navbar-mobile-drawer"
          onMouseDown={(event) => { if (event.target === event.currentTarget) handleCloseMenu(); }}
          onTouchStart={(event) => { if (event.target === event.currentTarget) handleCloseMenu(); }}
        >
          <div id="landing-mobile-navigation" ref={menuPanelRef} role="dialog" aria-modal="true" aria-label={t('navigation.menuLabel')} onKeyDown={handleMenuKeyDown} onMouseDown={(event) => event.stopPropagation()} onTouchStart={(event) => event.stopPropagation()} className="absolute end-0 top-0 z-30 h-full w-screen max-w-md overflow-y-auto border-s border-border bg-card/98 p-6 shadow-dialog backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B1220]/98">
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2.5">
                <div className="landing-logo-glow h-9 w-9 overflow-hidden rounded-xl bg-card">
                  <Image src={PublicLandingUrlConfig.ASSETS.LOGO} alt={t('brand.name')} width={36} height={36} className="h-full w-full object-cover" />
                </div>
                <span className="text-lg font-extrabold text-text-primary">
                  {t('brand.name') === 'GymSmart' ? (
                    <>Gym<span className="landing-brand-text font-black">Smart</span></>
                  ) : (
                    t('brand.name')
                  )}
                </span>
              </div>
              <button type="button" aria-label={t('navigation.closeMenu')} data-testid="public_landing-navbar-menu-close" onClick={handleCloseMenu} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-secondary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page">
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            <nav className="space-y-2" aria-label={t('shared.navigationMenu')}>
              {links.map(({ labelKey, href }) => (
                <Link key={labelKey} href={href} onClick={handleCloseMenu} data-testid={`public_landing-mobile-nav-${labelKey.split('.').pop() ?? 'item'}`} className="flex min-h-11 items-center rounded-xl border border-transparent px-4 py-3 font-semibold text-text-primary/90 motion-safe:transition-all motion-safe:duration-base hover:border-primary/40 hover:bg-primary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page">
                  {t(labelKey)}
                </Link>
              ))}
              <div className="pt-2 flex items-center justify-between gap-3 border-t border-border mt-2">
                <span data-testid="public_landing-mobile-theme-toggle"><ThemeToggle /></span>
                <Link href={PublicLandingUrlConfig.PAGES.ERP_LOGIN} onClick={handleCloseMenu} data-testid="public_landing-mobile-erp-login" className="landing-hero-primary-cta flex flex-1 min-h-11 items-center justify-center gap-2 rounded-xl font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page">
                  <LogIn size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>{t('footer.erpPortal')}</span>
                </Link>
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
