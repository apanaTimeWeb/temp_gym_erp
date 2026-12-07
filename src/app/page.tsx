import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, CalendarCheck, ChartNoAxesCombined, CreditCard, Dumbbell, Settings2, ShieldCheck, Users, ClipboardList } from "lucide-react";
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
  { icon: CalendarCheck, title: "Attendance & scheduling", description: "Member check-ins, staff attendance, trainer schedules and personal training assignments." },
  { icon: CreditCard, title: "Sales & finance", description: "Membership sales, point of sale, payments, expenses and invoices." },
  { icon: Dumbbell, title: "Training & coaching", description: "Workout plans, diet assignments, coaching sessions and member progress." },
  { icon: ChartNoAxesCombined, title: "Reports & analytics", description: "Membership trends, revenue, expenses and branch performance." },
  { icon: ShieldCheck, title: "Branches & staff", description: "Gym branches, staff records, payroll and access permissions." },
];

const workspaces = [
  { icon: Settings2, name: "Superadmin", detail: "Gym accounts, platform billing, configuration and support." },
  { icon: Building2, name: "Admin", detail: "Branch oversight, reporting, finance and staff." },
  { icon: ClipboardList, name: "Manager", detail: "Member services, sales, scheduling and daily operations." },
  { icon: Dumbbell, name: "Trainer", detail: "Training sessions, workout and diet plans, and member progress." },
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
            <p className="sg-kicker">GYM MANAGEMENT ERP</p>
            <h1 id="home-title">Run your gym business.<br /><span>Connect every branch.</span></h1>
            <p className="sg-lead">Manage memberships, sales, finance, attendance and coaching in one platform for single and multi-branch gyms.</p>
            <div className="sg-hero-actions">
              <a href="#platform" className="sg-button sg-secondary">Explore the platform <ArrowRight size={16} aria-hidden="true" /></a>
              <Link href={GYM_WEBSITE} data-testid="home-nav-public-landing" className="sg-text-link">Visit gym website <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          </div>
          <section id="workspaces" className="sg-workspace-panel" aria-labelledby="workspaces-title">
            <div className="sg-workspace-heading">
              <h2 id="workspaces-title">Role-based workspaces</h2>
              <p>Your account determines your workspace.</p>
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
            <h2 id="platform-title">Gym management features</h2>
            <p>Tools for the front desk, business office and training floor.</p>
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
