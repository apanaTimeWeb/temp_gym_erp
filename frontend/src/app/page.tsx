import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, CalendarCheck, ChartNoAxesCombined, CreditCard, Dumbbell, Settings2, ShieldCheck, Users, ClipboardList } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { appLocale } from "@/i18n/locale";
import { getHomeCopy } from "@/app/home_copy";
import "./home-surface.css";

const copy = getHomeCopy(appLocale);

export const metadata: Metadata = {
  title: copy.metaTitle,
  description: copy.metaDescription,
};

const LOGIN = "/frontend_auth/auth_login/login_credentials_and_demo_access";
const GYM_WEBSITE = "/frontend_public/public_landing";

export default function Home() {
  const c = getHomeCopy(appLocale);
  const capabilities = [
    { icon: Users, ...c.capabilities.members },
    { icon: CalendarCheck, ...c.capabilities.attendance },
    { icon: CreditCard, ...c.capabilities.finance },
    { icon: Dumbbell, ...c.capabilities.training },
    { icon: ChartNoAxesCombined, ...c.capabilities.reports },
    { icon: ShieldCheck, ...c.capabilities.branches },
  ];
  const workspaces = [
    { icon: Settings2, ...c.workspaces.superadmin },
    { icon: Building2, ...c.workspaces.admin },
    { icon: ClipboardList, ...c.workspaces.manager },
    { icon: Dumbbell, ...c.workspaces.trainer },
  ];

  return (
    <div className="sg-home">
      <a className="sg-skip" href="#main-content">{c.skipToContent}</a>
      <header className="sg-header">
        <div className="sg-container sg-header-inner">
          <div className="sg-brand">
            <Image src="/gym-brand-icon.svg" alt="" width={36} height={36} priority />
            <span>GymSmart <small>360 ERP</small></span>
          </div>
          <nav className="sg-nav" aria-label={c.navAriaLabel}>
            <a href="#workspaces">{c.navWorkspaces}</a>
          </nav>
          <div className="sg-header-actions">
            <ThemeToggle />
            <Link href={LOGIN} data-testid="home-nav-login" className="sg-button sg-primary">{c.signIn} <ArrowRight size={17} strokeWidth={2} aria-hidden="true" /></Link>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="sg-container">
        <section className="sg-hero" aria-labelledby="home-title">
          <div className="sg-hero-copy">
            <p className="sg-kicker">{c.kicker}</p>
            <h1 id="home-title">{c.heroTitleLine1}<br /><span>{c.heroTitleLine2}</span></h1>
            <p className="sg-lead">{c.heroLead}</p>
            <div className="sg-hero-actions">
              <a href="#platform" className="sg-button sg-secondary">{c.explorePlatform} <ArrowRight size={16} strokeWidth={2} aria-hidden="true" /></a>
              <Link href={GYM_WEBSITE} data-testid="home-nav-public-landing" className="sg-text-link">{c.visitGymWebsite} <ArrowRight size={15} strokeWidth={2} aria-hidden="true" /></Link>
            </div>
          </div>
          <section id="workspaces" className="sg-workspace-panel" aria-labelledby="workspaces-title">
            <div className="sg-workspace-heading">
              <h2 id="workspaces-title">{c.workspacesTitle}</h2>
              <p>{c.workspacesSubtitle}</p>
            </div>
            <div className="sg-role-list">
              {workspaces.map(({ icon: RoleIcon, name, detail }) => (
                <article key={name}>
                  <span className="sg-role-icon"><RoleIcon size={17} strokeWidth={1.8} aria-hidden="true" /></span>
                  <div><h3>{name}</h3><p>{detail}</p></div>
                </article>
              ))}
            </div>
          </section>
        </section>
        <section id="platform" className="sg-section" aria-labelledby="platform-title">
          <div className="sg-section-heading">
            <h2 id="platform-title">{c.platformTitle}</h2>
            <p>{c.platformSubtitle}</p>
          </div>
          <div className="sg-feature-grid">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article className="sg-feature" key={title}>
                <span className="sg-icon"><Icon size={19} strokeWidth={1.8} aria-hidden="true" /></span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="sg-footer">
        <div className="sg-container sg-footer-inner">
          <span>GymSmart 360 ERP</span>
        </div>
      </footer>
    </div>
  );
}
