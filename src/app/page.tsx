import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, ChartNoAxesCombined, CreditCard, Dumbbell, ShieldCheck, Users } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./home-surface.css";

const LOGIN = "/frontend_auth/auth_login/login_credentials_and_demo_access";
const GYM_WEBSITE = "/frontend_public/public_landing";

const capabilities = [
  { icon: Users, title: "Memberships", description: "Manage member profiles, memberships and renewals from one place." },
  { icon: CalendarCheck, title: "Attendance & scheduling", description: "Organize check-ins, class schedules and day-to-day gym activities." },
  { icon: CreditCard, title: "Billing & finance", description: "Track invoices, payments and financial records." },
  { icon: Dumbbell, title: "Personal training", description: "Coordinate trainer schedules, personal training sessions and member programs." },
  { icon: ChartNoAxesCombined, title: "Business reporting", description: "Review operational activity and financial performance to guide your decisions." },
  { icon: ShieldCheck, title: "Team & access", description: "Organize staff responsibilities and role-based access." },
];

const workspaces = [
  { name: "Superadmin", detail: "Platform administration and gym account oversight." },
  { name: "Admin", detail: "Business management, financial oversight and team administration." },
  { name: "Manager", detail: "Daily operations, member services and front-desk workflows." },
  { name: "Trainer", detail: "Member coaching, training programs and session management." },
];

export default function Home() {
  return (
    <div className="sg-home">
      <a className="sg-skip" href="#main-content">Skip to content</a>
      <header className="sg-header">
        <div className="sg-container sg-header-inner">
          <div className="sg-brand">
            <Image src="/gym-brand-icon.svg" alt="" width={40} height={40} priority />
            <span>GymSmart <small>360 ERP</small></span>
          </div>
          <nav className="sg-nav" aria-label="Main navigation">
            <a href="#workspaces">Workspaces</a>
          </nav>
          <div className="sg-header-actions">
            <ThemeToggle />
            <Link href={LOGIN} data-testid="home-nav-login" className="sg-button sg-primary">Sign in <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="sg-container">
        <section className="sg-hero" aria-labelledby="home-title">
          <div className="sg-hero-copy">
            <p className="sg-kicker">GYM MANAGEMENT PLATFORM</p>
            <h1 id="home-title">Run your gym.<br /><span>Grow your business.</span></h1>
            <p className="sg-lead">Manage memberships, attendance, billing and staff in one workspace built for fitness businesses.</p>
            <div className="sg-hero-actions">
              <a href="#platform" className="sg-button sg-secondary">Explore the platform <ArrowRight size={17} aria-hidden="true" /></a>
              <Link href={GYM_WEBSITE} data-testid="home-nav-public-landing" className="sg-text-link">Visit gym website <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="sg-showcase" aria-hidden="true">
            <Image src="/images/gymsmart-ribbon.png" alt="" width={2172} height={724} sizes="(max-width: 900px) 90vw, 44vw" className="sg-art" />
            <Image src="/gym-brand-icon.svg" alt="" width={112} height={112} className="sg-art-mark" />
          </div>
        </section>
        <section id="platform" className="sg-section" aria-labelledby="platform-title">
          <div className="sg-section-heading">
            <p className="sg-kicker">THE PLATFORM</p>
            <h2 id="platform-title">Built for the way gyms work.</h2>
            <p>From the front desk to financial oversight, keep daily operations organized.</p>
          </div>
          <div className="sg-feature-grid">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article className="sg-feature" key={title}>
                <span className="sg-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="workspaces" className="sg-section sg-workspaces" aria-labelledby="workspaces-title">
          <div className="sg-section-heading">
            <p className="sg-kicker">YOUR TEAM</p>
            <h2 id="workspaces-title">One platform. Distinct responsibilities.</h2>
            <p>Your assigned account determines which workspace you can access.</p>
          </div>
          <div className="sg-role-list">
            {workspaces.map(({ name, detail }) => (
              <article key={name}><h3>{name}</h3><p>{detail}</p></article>
            ))}
          </div>
        </section>
      </main>
      <footer className="sg-footer">
        <div className="sg-container sg-footer-inner">
          <span>GymSmart 360 ERP</span>
          <span>Gym management software</span>
        </div>
      </footer>
    </div>
  );
}
