import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, ChartNoAxesCombined, CreditCard, Dumbbell, ShieldCheck, Users } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./home-surface.css";

export const metadata: Metadata = {
  title: "GymSmart 360 ERP | Gym Management Platform",
  description: "A gym management platform for memberships, attendance, sales, finance, branch operations and personal training.",
};

const LOGIN = "/frontend_auth/auth_login/login_credentials_and_demo_access";
const GYM_WEBSITE = "/frontend_public/public_landing";

const capabilities = [
  { icon: Users, title: "Member management", description: "Member directory, membership plans, renewals and inquiries." },
  { icon: CalendarCheck, title: "Attendance & scheduling", description: "Member check-ins, staff attendance, trainer schedules and PT assignments." },
  { icon: CreditCard, title: "Sales & finance", description: "Membership sales, store POS, payments, expenses and invoices." },
  { icon: Dumbbell, title: "Training & coaching", description: "Workout plans, diet assignments, coaching sessions and member progress." },
  { icon: ChartNoAxesCombined, title: "Reports & analytics", description: "Membership trends, revenue, expenses and branch performance." },
  { icon: ShieldCheck, title: "Branches & staff", description: "Gym branches, staff records, payroll and access permissions." },
];

const workspaces = [
  { name: "Superadmin", detail: "Gym accounts, platform subscriptions, configuration and support." },
  { name: "Admin", detail: "Branch oversight, business reports, finance and staff management." },
  { name: "Manager", detail: "Front desk, member services, sales, scheduling and daily operations." },
  { name: "Trainer", detail: "Training sessions, workout and diet plans, and member progress." },
];

export default function Home() {
  return (
    <div className="sg-home">
      <a className="sg-skip" href="#main-content">Skip to content</a>
      <header className="sg-header">
        <div className="sg-container sg-header-inner">
          <div className="sg-brand">
            <Image src="/gym-brand-icon.svg" alt="" width={36} height={36} priority />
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
            <h1 id="home-title">Manage your gym.<br /><span>Connect your operations.</span></h1>
            <p className="sg-lead">GymSmart brings memberships, attendance, sales, staff and personal training into one platform.</p>
            <div className="sg-hero-actions">
              <a href="#platform" className="sg-button sg-secondary">Explore the platform <ArrowRight size={17} aria-hidden="true" /></a>
              <Link href={GYM_WEBSITE} data-testid="home-nav-public-landing" className="sg-text-link">Visit fitness website <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="sg-showcase" aria-hidden="true">
            <Image src="/images/gymsmart-ribbon.png" alt="" width={2172} height={724} sizes="(max-width: 900px) 90vw, 44vw" className="sg-art" />
            <Image src="/gym-brand-icon.svg" alt="" width={80} height={80} className="sg-art-mark" />
          </div>
        </section>
        <section id="platform" className="sg-section" aria-labelledby="platform-title">
          <div className="sg-section-heading">
            <p className="sg-kicker">THE PLATFORM</p>
            <h2 id="platform-title">Gym management features</h2>
          </div>
          <div className="sg-feature-grid">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article className="sg-feature" key={title}>
                <span className="sg-icon"><Icon size={19} strokeWidth={1.8} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="workspaces" className="sg-section sg-workspaces" aria-labelledby="workspaces-title">
          <div className="sg-section-heading">
            <p className="sg-kicker">YOUR TEAM</p>
            <h2 id="workspaces-title">Role-based workspaces</h2>
            <p>Each workspace is designed for a different operational role.</p>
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
          <span>Gym operations & management</span>
        </div>
      </footer>
    </div>
  );
}
