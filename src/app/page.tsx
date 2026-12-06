import Image from "next/image";
import Link from "next/link";
import {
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
  Crown,
  Building2,
  Briefcase,
  Dumbbell,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./home-surface.css";

export default function Home() {
  const heroStats = [
    {
      label: "Gyms Managed",
      value: "500+",
      icon: TrendingUp,
      borderClass: "border-orange-500/35",
      barClass: "from-[#FF5A1F] to-[#EC4899]",
      iconClass: "bg-primary-subtle text-primary border-orange-500/30",
    },
    {
      label: "Active Members",
      value: "2L+",
      icon: Users,
      borderClass: "border-sky-500/35",
      barClass: "from-sky-400 to-indigo-500",
      iconClass: "bg-info-bg text-info-text border-sky-500/30",
    },
    {
      label: "Uptime SLA",
      value: "99.9%",
      icon: Zap,
      borderClass: "border-emerald-500/35",
      barClass: "from-emerald-400 to-teal-500",
      iconClass: "bg-success-bg text-success-text border-emerald-500/30",
    },
  ];

  const rolePortals = [
    {
      role: "Superadmin",
      desc: "Multi-gym fleet, plans & platform telemetry",
      icon: Crown,
      chipClass: "border-purple-500/35 bg-purple-bg text-purple-text hover:border-purple-400",
      dotClass: "bg-purple-500",
    },
    {
      role: "Admin",
      desc: "Gym owner analytics, revenue & governance",
      icon: Building2,
      chipClass: "border-sky-500/35 bg-info-bg text-info-text hover:border-sky-400",
      dotClass: "bg-sky-400",
    },
    {
      role: "Manager",
      desc: "Front desk, members, staff HR & payroll",
      icon: Briefcase,
      chipClass: "border-emerald-500/35 bg-success-bg text-success-text hover:border-emerald-400",
      dotClass: "bg-emerald-400",
    },
    {
      role: "Trainer",
      desc: "PT sessions, workout & diet coaching",
      icon: Dumbbell,
      chipClass: "border-orange-500/35 bg-primary-subtle text-primary hover:border-orange-400",
      dotClass: "bg-[#FF5A1F]",
    },
  ];

  const capabilities = [
    "Members, tiered plans & renewals",
    "Attendance & biometric readiness",
    "Finance, HR & payroll workflows",
    "WhatsApp & email automation",
  ];

  const features = [
    {
      step: "01",
      title: "Member Management",
      desc: "Comprehensive lifecycle tracking, biometric check-in, freeze controls, and tiered memberships.",
      icon: Users,
      borderClass: "border-sky-500/35 hover:border-sky-400/70",
      barClass: "from-sky-400 via-cyan-400 to-indigo-500",
      iconBoxClass: "bg-info-bg text-info-text border-sky-500/30",
      tagClass: "text-info-text bg-info-bg border-sky-500/25",
    },
    {
      step: "02",
      title: "Class & Attendance",
      desc: "Real-time automated attendance logging, weekly shift calendars, and PT session allocation.",
      icon: CalendarCheck,
      borderClass: "border-emerald-500/35 hover:border-emerald-400/70",
      barClass: "from-emerald-400 via-teal-400 to-cyan-400",
      iconBoxClass: "bg-success-bg text-success-text border-emerald-500/30",
      tagClass: "text-success-text bg-success-bg border-emerald-500/25",
    },
    {
      step: "03",
      title: "Revenue & Billing",
      desc: "Automated recurring invoices, multi-gateway payments, cashier day-end tally & expense ledger.",
      icon: TrendingUp,
      borderClass: "border-orange-500/35 hover:border-orange-400/70",
      barClass: "from-[#FF5A1F] via-[#EC4899] to-amber-400",
      iconBoxClass: "bg-primary-subtle text-primary border-orange-500/30",
      tagClass: "text-primary bg-primary-subtle border-orange-500/25",
    },
  ];

  return (
    <div className="sg-home-canvas relative flex min-h-screen flex-col overflow-x-clip text-text-primary">
      <div aria-hidden="true" className="sg-home-grid-overlay pointer-events-none fixed inset-0 z-0" />

      {/* Top Sticky Command Header */}
      <header className="sg-navbar-surface sticky top-0 z-50 h-[72px] w-full backdrop-blur-2xl">
        <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2.5px]" />
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <div className="sg-logo-glow h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-card">
              <Image
                src="/gym-brand-icon.svg"
                alt="GymSmart"
                width={40}
                height={40}
                sizes="40px"
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
                  Gym<span className="sg-brand-text font-black">Smart</span>
                </span>
                <span className="hidden rounded-full border border-orange-500/30 bg-primary-subtle px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary sm:inline-flex">
                  360 ERP
                </span>
              </div>
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-text-secondary sm:block">
                Gym Management Made Simple
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-success-bg px-3 py-1 text-xs font-semibold text-success-text lg:inline-flex">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
              System Online &amp; Secure
            </span>

            <Link
              href="/frontend_public/public_landing"
              data-testid="home-nav-public-landing"
              className="hidden min-h-10 items-center gap-1.5 rounded-xl border border-sky-500/30 bg-info-bg px-3.5 py-2 text-xs font-semibold text-info-text transition hover:border-sky-400 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring md:inline-flex sm:text-sm"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Public Website</span>
            </Link>

            <Link
              href="/frontend_auth/auth_login/login_credentials_and_demo_access"
              data-testid="home-nav-login"
              className="sg-primary-cta inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-on-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:px-4 sm:text-sm"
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
          {/* Zone 1: Executive Split Hero (Mirrors Login Page Story + Stats + Role Matrix) */}
          <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Hero Story */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-card/90 px-3.5 py-1.5 text-xs font-semibold text-text-secondary shadow-card backdrop-blur-md sm:text-sm">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Enterprise Multi-Role Gym Platform &bull; Next.js App Router</span>
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-text-primary sm:text-5xl xl:text-6xl">
                Run Your Gym.{" "}
                <span className="sg-brand-text block sm:inline font-black">
                  Not Spreadsheets.
                </span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base lg:text-lg">
                The all-in-one fitness operations command center engineered with strict role isolation,
                obsidian &amp; daylight design tokens, real-time analytics, and instant multi-role access.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  data-testid="home-hero-login-btn"
                  className="sg-primary-cta inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl px-6 py-3 text-sm font-bold text-on-primary transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-base"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  <span>Sign In to ERP Portal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/frontend_public/public_landing"
                  data-testid="home-hero-landing-btn"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-card/90 px-6 py-3 text-sm font-semibold text-text-primary shadow-card backdrop-blur-md transition-all hover:border-sky-400 hover:bg-info-bg hover:text-info-text active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-base"
                >
                  <ExternalLink className="h-5 w-5 text-info-text" aria-hidden="true" />
                  <span>Explore Public Website</span>
                </Link>
              </div>

              {/* Capabilities Pills Grid */}
              <ul className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                {capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card/80 px-3.5 py-2.5 text-xs font-medium text-text-primary shadow-card backdrop-blur-md sm:text-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Interactive-Style ERP Command Showcase (Exact Twin to Login Screen) */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card/95 p-5 shadow-card backdrop-blur-xl sm:p-6">
                <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />

                {/* Card Header with Real Logo Crest */}
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="sg-logo-glow h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-card">
                      <Image
                        src="/gym-brand-icon.svg"
                        alt="GymSmart Portal Crest"
                        width={44}
                        height={44}
                        sizes="44px"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-text-primary">
                        Gym<span className="sg-brand-text font-black">Smart</span> Access Hub
                      </p>
                      <p className="truncate text-xs text-text-secondary">
                        4 Color-Coded Role Workspaces
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success-text">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                    Live
                  </span>
                </div>

                {/* 3 Color-Coded Hero KPI Stats (Matches Login Hero 1-to-1) */}
                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {heroStats.map((stat) => {
                    const StatIcon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className={`relative overflow-hidden rounded-xl border ${stat.borderClass} bg-page/80 p-3.5 transition-all hover:-translate-y-0.5`}
                      >
                        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${stat.barClass}`} />
                        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${stat.iconClass}`}>
                          <StatIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <p className="mt-2.5 text-xl font-extrabold tabular-nums leading-none text-text-primary">
                          {stat.value}
                        </p>
                        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {stat.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Color-Coded Multi-Role Quick Launcher Pills */}
                <div className="mb-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-text-secondary">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      1-Click Demo Portals
                    </span>
                    <span className="text-[11px] font-medium text-text-secondary">RBAC Ready</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {rolePortals.map((item) => {
                      const RoleIcon = item.icon;
                      return (
                        <Link
                          key={item.role}
                          href={`/frontend_auth/auth_login/login_credentials_and_demo_access?role=${item.role.toLowerCase()}`}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all hover:brightness-110 ${item.chipClass}`}
                        >
                          <RoleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold">{item.role}</p>
                            <p className="truncate text-[10px] text-text-secondary">{item.desc}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  className="sg-primary-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-on-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Open ERP Login Screen</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Zone 2: Dual Destination Portals (Color-Coded Cyan vs Brand Gradient) */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Public Portal Card (Sky / Cyan) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-500/35 bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-sky-400/70">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-500" />
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-sky-500/30 bg-info-bg text-info-text">
                  <Dumbbell className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-extrabold text-text-primary">
                  Public Landing Portal
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Client-facing storefront with interactive BMI calculator, transformation stories, class timetables, membership plans, trainer directories, and lead capture forms.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="rounded-lg border border-sky-500/25 bg-info-bg px-2.5 py-1 text-xs font-semibold text-info-text">BMI Calculator</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Class Schedule</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Online Booking</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Trainer Directory</span>
                </div>
              </div>
              <div className="pt-6">
                <Link
                  href="/frontend_public/public_landing"
                  data-testid="home-portal-landing-link"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-info-bg px-4 py-2.5 text-sm font-bold text-info-text transition hover:border-sky-400 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>Launch Public Website</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Auth Portal Card (Orange / Pink / Violet Brand Signature) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-orange-500/35 bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-orange-400/70">
              <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-orange-500/30 bg-primary-subtle text-primary">
                  <Lock className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-extrabold text-text-primary">
                  ERP Authentication Suite
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Enterprise security gate with multi-role RBAC, CSRF-hardened cookie storage, session auto-refresh, role-based dashboard redirects, and 1-click test credentials.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="rounded-lg border border-purple-500/25 bg-purple-bg px-2.5 py-1 text-xs font-semibold text-purple-text">Multi-Role RBAC</span>
                  <span className="rounded-lg border border-orange-500/25 bg-primary-subtle px-2.5 py-1 text-xs font-semibold text-primary">1-Click Demo Logins</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">Session Refresh</span>
                  <span className="rounded-lg border border-border bg-page/80 px-2.5 py-1 text-xs font-medium text-text-secondary">256-Bit Security</span>
                </div>
              </div>
              <div className="pt-6">
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  data-testid="home-portal-auth-link"
                  className="sg-primary-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-on-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Access ERP Login</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Zone 3: 3 Jewel-Coded Core Feature Pillars */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`relative overflow-hidden rounded-2xl border ${item.borderClass} bg-card/95 p-6 shadow-card backdrop-blur-xl transition-all hover:-translate-y-0.5`}
                >
                  <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${item.barClass}`} />
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${item.iconBoxClass}`}>
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${item.tagClass}`}>
                      Pillar {item.step}
                    </span>
                  </div>
                  <h3 className="mb-2 text-lg font-extrabold text-text-primary">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Zone 4: Bottom Callout Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-card/95 p-6 shadow-card backdrop-blur-xl sm:p-8">
            <div aria-hidden="true" className="sg-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="sg-logo-glow hidden h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-card sm:block">
                  <Image src="/gym-brand-icon.svg" alt="" width={48} height={48} sizes="48px" className="h-full w-full object-cover" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-extrabold text-text-primary">
                    Ready for Production &amp; Role Verification
                  </h2>
                  <p className="text-sm text-text-secondary">
                    Sign in to any role portal via <code className="rounded-md border border-border bg-input px-1.5 py-0.5 text-primary">src/app/frontend_auth</code> or explore <code className="rounded-md border border-border bg-input px-1.5 py-0.5 text-info-text">src/app/frontend_public</code>.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/frontend_public/public_landing"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-info-bg px-4 py-2 text-sm font-bold text-info-text transition hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>Public Landing</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/frontend_auth/auth_login/login_credentials_and_demo_access"
                  className="sg-primary-cta inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-on-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Login</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border bg-header-translucent px-4 py-7 text-text-secondary backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center text-xs sm:flex-row sm:text-left">
          <div className="flex items-center gap-2.5">
            <Image src="/gym-brand-icon.svg" alt="" width={20} height={20} className="h-5 w-5 rounded-md" aria-hidden="true" />
            <span>GymSmart 360 ERP &bull; Built with Next.js App Router, Tailwind CSS v4, TypeScript &amp; TanStack Query</span>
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
