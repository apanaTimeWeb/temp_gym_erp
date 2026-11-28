import Link from "next/link";
import {
  Dumbbell,
  Users,
  CalendarCheck,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  LogIn,
  ExternalLink,
  Sparkles,
  Lock,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./home-surface.css";

export default function Home() {
  const heroStats = [
    { label: "Gyms Managed", value: "500+", icon: TrendingUp },
    { label: "Active Members", value: "2L+", icon: Users },
    { label: "Uptime SLA", value: "99.9%", icon: Zap },
  ];

  const capabilities = [
    "Multi-role RBAC portals (Superadmin, Admin, Manager, Trainer)",
    "Biometric check-in & real-time attendance engine",
    "Automated invoicing, payroll ledger & analytics",
    "WhatsApp alerts, email campaigns & 1-click demo access",
  ];

  const features = [
    {
      title: "Member Management",
      desc: "Comprehensive lifecycle tracking, biometric check-in, and tiered memberships.",
      icon: Users,
    },
    {
      title: "Class & Attendance",
      desc: "Real-time automated attendance logging, scheduling, and trainer allocation.",
      icon: CalendarCheck,
    },
    {
      title: "Revenue & Billing",
      desc: "Automated recurring invoices, multi-gateway payments, and granular financial reporting.",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="sg-home-canvas relative flex min-h-screen flex-col overflow-x-clip text-text-primary">
      <div aria-hidden="true" className="sg-home-grid-overlay pointer-events-none fixed inset-0 z-0" />

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-50 h-16 w-full border-b border-border bg-header-translucent backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <div className="sg-primary-glow flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
              <Dumbbell className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
                SMART GYM <span className="text-primary">360</span>
              </span>
              <span className="hidden rounded-full border border-primary/30 bg-primary-subtle px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary sm:inline-flex">
                ERP v1.0
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-success/30 bg-success-bg px-3 py-1 text-xs font-semibold text-success-text lg:inline-flex">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
              System Operational
            </span>

            <Link
              href="/frontend_public/public_landing"
              data-testid="home-nav-public-landing"
              className="hidden min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card/80 px-3.5 py-2 text-sm font-semibold text-text-secondary transition hover:border-primary/50 hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring md:inline-flex"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Public Website</span>
            </Link>

            <Link
              href="/frontend_auth/auth_login/login_credentials_and_demo_access"
              data-testid="home-nav-login"
              className="sg-primary-glow inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-on-primary transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:px-4 sm:text-sm"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign In / Demo</span>
            </Link>

            <div className="border-l border-border pl-2 sm:pl-3">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 py-10 sm:px-6 md:py-14 lg:py-16">
        <div className="mx-auto max-w-6xl space-y-12 md:space-y-16">
          {/* Executive Split Hero (Matches Login Split Canvas) */}
          <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 px-3.5 py-1.5 text-xs font-semibold text-text-secondary shadow-card backdrop-blur-md sm:text-sm">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Next.js App Router &bull; Enterprise Multi-Role Architecture</span>
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight text-text-primary sm:text-5xl xl:text-6xl">
                Next-Generation{" "}
                <span className="text-primary">Gym ERP</span> Platform
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base lg:text-lg">
                Unified fitness club command center engineered with module isolation,
                obsidian &amp; daylight design tokens, TanStack Query v5, Zustand state,
                and strict schema validation.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  data-testid="home-hero-login-btn"
                  className="sg-primary-glow inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-on-primary transition-all hover:bg-primary-hover hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-base"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  <span>Sign In to ERP Portal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/frontend_public/public_landing"
                  data-testid="home-hero-landing-btn"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/90 px-6 py-3 text-sm font-semibold text-text-primary shadow-card backdrop-blur-md transition-all hover:border-primary/60 hover:bg-surface-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-base"
                >
                  <ExternalLink className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span>Explore Public Website</span>
                </Link>
              </div>

              {/* Instant Demo Role Bar */}
              <div className="pt-1">
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  className="inline-flex max-w-full items-center gap-2 rounded-xl border border-primary/25 bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-primary/50 hover:brightness-110"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate sm:whitespace-normal">
                    1-Click Demo Profiles: Superadmin &bull; Admin &bull; Manager &bull; Trainer
                  </span>
                </Link>
              </div>
            </div>

            {/* Right Executive Snapshot Card (Visual Twin to Login Card & Hero Stats) */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card/95 p-5 shadow-card backdrop-blur-xl sm:p-7">
                <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />

                <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary-subtle text-primary">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-text-primary">Command Center Ready</p>
                      <p className="text-xs text-text-secondary">Role-isolated workspace telemetry</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success-text">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
                    Live
                  </span>
                </div>

                {/* Matching 3 KPI Stats */}
                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {heroStats.map((stat) => {
                    const StatIcon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="relative overflow-hidden rounded-xl border border-border bg-page/80 p-3.5 transition-all hover:border-primary/40"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                          <StatIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <p className="mt-2.5 text-xl font-extrabold tabular-nums leading-none text-text-primary">
                          {stat.value}
                        </p>
                        <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                          {stat.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Capability Checklist */}
                <ul className="mb-6 space-y-2.5">
                  {capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2.5 text-xs text-text-secondary sm:text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  className="sg-primary-glow inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Continue to ERP Sign In</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Portal Gateways */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Public Portal Card */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-primary/50">
              <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85" />
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle text-primary">
                  <Dumbbell className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-text-primary">
                  Public Landing Portal
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Client-facing storefront with interactive BMI calculator, transformation stories, class timetables, membership plans, trainer directories, and lead capture forms.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">BMI Calculator</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Class Schedule</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Online Booking</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Trainer Directory</span>
                </div>
              </div>
              <div className="pt-6">
                <Link
                  href="/frontend_public/public_landing"
                  data-testid="home-portal-landing-link"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-page/80 px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:border-primary hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>Launch Public Website</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Auth Portal Card */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-primary/50">
              <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85" />
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle text-primary">
                  <Lock className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-text-primary">
                  ERP Authentication Suite
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Enterprise security gate with multi-role RBAC, CSRF-hardened cookie storage, session auto-refresh, role-based dashboard redirects, and 1-click test credentials.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Multi-Role RBAC</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">1-Click Demo Logins</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Session Refresh</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Password Reset</span>
                </div>
              </div>
              <div className="pt-6">
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  data-testid="home-portal-auth-link"
                  className="sg-primary-glow inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Access ERP Login</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Core Feature Pillars */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="relative overflow-hidden rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-primary/50"
                >
                  <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-75" />
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle text-primary">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mb-2 text-lg font-bold text-text-primary">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Bottom Architecture Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl sm:p-8">
            <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-text-primary">
                  Ready for Production &amp; Testing
                </h2>
                <p className="text-sm text-text-secondary">
                  The <code className="rounded-md border border-border bg-input px-1.5 py-0.5 text-primary">src/app/frontend_public</code> and <code className="rounded-md border border-border bg-input px-1.5 py-0.5 text-primary">src/app/frontend_auth</code> modules are integrated and ready.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/frontend_public/public_landing"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-page/80 px-4 py-2 text-sm font-semibold text-text-primary transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>Public Landing</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  className="sg-primary-glow inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>ERP Login</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border bg-header-translucent px-4 py-7 text-text-secondary backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center text-xs sm:flex-row sm:text-left">
          <div>
            Smart Gym 360 ERP &bull; Built with Next.js App Router, Tailwind CSS v4, TypeScript &amp; TanStack Query
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/frontend_public/public_landing" className="transition hover:text-primary">
              Public Website
            </Link>
            <span aria-hidden="true">&bull;</span>
            <Link href="/frontend_auth/auth_login/login_credentials_and_demo_access" className="transition hover:text-primary">
              ERP Sign In
            </Link>
            <span aria-hidden="true">&bull;</span>
            <Link href="/" className="transition hover:text-primary">
              Home
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
