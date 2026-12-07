"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon, type IconName } from "./Icons";
import { launchDemo, resetPassword, signIn, type DemoRole, type LoginInput } from "./auth";
import styles from "./GymSmartLogin.module.css";

export type DemoCredentialsMap = Partial<Record<DemoRole, { email: string; password: string }>>;

const DEFAULT_DEMO_CREDENTIALS: Record<DemoRole, { email: string; password: string }> = {
  superadmin: { email: "superadmin@gymsmart.com", password: "DemoPassword123!" },
  admin: { email: "admin@gymsmart.com", password: "DemoPassword123!" },
  manager: { email: "manager@gymsmart.com", password: "DemoPassword123!" },
  trainer: { email: "trainer@gymsmart.com", password: "DemoPassword123!" },
};

type Props = {
  homeHref?: string;
  /** Set a prefix here if your application uses a Next.js basePath. */
  ribbonSrc?: string;
  /** Pre-selected demo role on mount (e.g. from ?role= query param). */
  initialRole?: DemoRole;
  /** Demo credentials used to auto-fill email/password when selecting a demo role; pass null to disable demo controls. */
  demoCredentials?: DemoCredentialsMap | null;
  /** Client-side callbacks let you use your existing auth service instead of auth.ts. */
  onSignIn?: (input: LoginInput) => Promise<void>;
  onDemo?: (role: DemoRole) => Promise<void>;
  onResetPassword?: (email: string) => Promise<void>;
};

const features: { icon: IconName; label: string }[] = [
  { icon: "users", label: "Memberships & plans" },
  { icon: "calendar", label: "Attendance & access" },
  { icon: "coins", label: "Finance & payroll" },
  { icon: "mail", label: "WhatsApp & email" },
];

const roles: { id: DemoRole; name: string; tag: string; icon: IconName }[] = [
  { id: "superadmin", name: "Superadmin", tag: "Platform", icon: "crown" },
  { id: "admin", name: "Admin", tag: "Owner", icon: "building" },
  { id: "manager", name: "Manager", tag: "Operations", icon: "briefcase" },
  { id: "trainer", name: "Trainer", tag: "Coaching", icon: "dumbbell" },
];

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const messageFrom = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

function BrandMark() {
  return <span className={styles.brandMark} aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none">
      <path d="M16 6h16l10 10v16L32 42H16L6 32V16L16 6Z" stroke="currentColor" strokeWidth="2.8" />
      <path d="M12 19v10m5-14v18m14-18v18m5-14v10M17 24h4l3-7 4 14 3-7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>;
}

export default function GymSmartLogin({
  homeHref = "/",
  ribbonSrc = "/images/gymsmart-ribbon.png",
  initialRole = "admin",
  demoCredentials = DEFAULT_DEMO_CREDENTIALS,
  onSignIn = signIn,
  onDemo = launchDemo,
  onResetPassword = resetPassword,
}: Props) {
  const uid = useId();
  const initialCreds = demoCredentials?.[initialRole];
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [email, setEmail] = useState(initialCreds?.email ?? "");
  const [password, setPassword] = useState(initialCreds?.password ?? "");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<DemoRole>(initialRole);
  const [pending, setPending] = useState<"login" | "demo" | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const resetEmailRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const forgotRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gymsmart-theme");
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch { /* The page also works when storage is disabled. */ }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("gymsmart-theme", next); } catch { /* Optional preference. */ }
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const nextErrors: typeof errors = {};
    if (!isEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    setError("");
    setNotice("");
    if (nextErrors.email) { emailRef.current?.focus(); return; }
    if (nextErrors.password) { passwordRef.current?.focus(); return; }
    setPending("login");
    try {
      await onSignIn({ email: email.trim(), password, remember });
      setNotice("Signed in successfully — redirecting to your workspace…");
      window.setTimeout(() => setPending(null), 8000);
    } catch (problem) {
      setError(messageFrom(problem));
      setPending(null);
    }
  }

  function selectDemoRole(role: DemoRole) {
    setSelectedRole(role);
    const creds = demoCredentials?.[role];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
    }
    setErrors({});
    setError("");
    setNotice("");
  }

  useEffect(() => {
    setSelectedRole(initialRole);
    const creds = demoCredentials?.[initialRole];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
    }
  }, [initialRole, demoCredentials]);

  async function handleDemo() {
    if (pending) return;
    const creds = demoCredentials?.[selectedRole];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
    }
    setErrors({});
    setError("");
    setNotice("");
    setPending("demo");
    const roleLabel = roles.find(r => r.id === selectedRole)?.name ?? selectedRole;
    try {
      await onDemo(selectedRole);
      setNotice(`${roleLabel} demo ready — opening workspace…`);
      window.setTimeout(() => setPending(null), 8000);
    } catch (problem) {
      setError(messageFrom(problem));
      setPending(null);
    }
  }

  function openReset() {
    setResetEmail(email);
    setResetError("");
    setResetSent(false);
    dialogRef.current?.showModal();
    resetEmailRef.current?.focus();
  }

  function closeReset() {
    if (!resetBusy) dialogRef.current?.close();
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (resetBusy) return;
    setResetError("");
    if (!isEmail(resetEmail.trim())) {
      setResetError("Enter a valid email address.");
      resetEmailRef.current?.focus();
      return;
    }
    setResetBusy(true);
    try { await onResetPassword(resetEmail.trim()); setResetSent(true); }
    catch (problem) { setResetError(messageFrom(problem)); }
    finally { setResetBusy(false); }
  }

  return (
    <div className={styles.page} data-theme={theme}>
      <a className={styles.skipLink} href={`#${uid}-signin`}>Skip to sign in</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a href={homeHref} className={styles.brand} aria-label="GymSmart home">
            <BrandMark /><span>GymSmart</span>
          </a>
          <nav className={styles.headerActions} aria-label="Page navigation">
            <a href={homeHref} className={styles.homeLink}>Back to home</a>
            <span className={styles.headerDivider} aria-hidden="true" />
            <button type="button" className={styles.themeButton} onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
          </nav>
        </header>

        <main className={styles.main}>
          <section className={styles.story} aria-labelledby={`${uid}-headline`}>
            <div className={styles.storyCopy}>
              <p className={styles.eyebrow}>Built for ambition</p>
              <h1 className={styles.headline} id={`${uid}-headline`}>
                <span>Run your gym.</span>
                <span className={styles.gradientText}>Not<br />spreadsheets.</span>
              </h1>
              <p className={styles.description}>One workspace for your members, your team,<br className={styles.desktopBreak} /> and your next chapter.</p>
              <ul className={styles.features}>
                {features.map(feature => <li key={feature.label}><Icon name={feature.icon} /><span>{feature.label}</span></li>)}
              </ul>
            </div>

            <div className={styles.ribbon} aria-hidden="true">
              {/* Decorative only: keep the full UI as accessible HTML, not a screenshot. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ribbonSrc} width="2172" height="724" alt="" draggable="false" />
            </div>

            <dl className={styles.metrics} aria-label="GymSmart at a glance">
              <div><dt>Gyms managed</dt><dd>500+</dd></div>
              <div><dt>Active members</dt><dd>2L+</dd></div>
              <div><dt>Uptime SLA</dt><dd>99.9%</dd></div>
            </dl>
          </section>

          <section className={styles.auth} id={`${uid}-signin`} aria-labelledby={`${uid}-welcome`} tabIndex={-1}>
            <div className={styles.authInner}>
              <div className={styles.authHeading}>
                <p className={styles.authEyebrow}>Your workspace awaits</p>
                <h2 id={`${uid}-welcome`}>Welcome back.</h2>
                <p>Sign in to your GymSmart account</p>
              </div>

              <form className={styles.form} onSubmit={handleSignIn} noValidate aria-busy={pending === "login"}>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-email`}>Email address</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.email)}>
                    <Icon name="mail" />
                    <input ref={emailRef} id={`${uid}-email`} name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@yourgym.com" required value={email} onChange={event => { setEmail(event.target.value); setErrors(current => ({ ...current, email: undefined })); setError(""); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${uid}-email-error` : undefined} />
                  </div>
                  {errors.email && <p id={`${uid}-email-error`} className={styles.fieldError}>{errors.email}</p>}
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-password`}>Password</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.password)}>
                    <Icon name="lock" />
                    <input ref={passwordRef} id={`${uid}-password`} name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" required value={password} onChange={event => { setPassword(event.target.value); setErrors(current => ({ ...current, password: undefined })); setError(""); }} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? `${uid}-password-error` : undefined} />
                    <button className={styles.passwordToggle} type="button" onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eye-off" : "eye"} /></button>
                  </div>
                  {errors.password && <p id={`${uid}-password-error`} className={styles.fieldError}>{errors.password}</p>}
                </div>
                <div className={styles.formOptions}>
                  <label className={styles.remember}><input name="remember" type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} /><span>Remember me</span></label>
                  <button ref={forgotRef} type="button" className={styles.textButton} onClick={openReset} disabled={Boolean(pending)}>Forgot password?</button>
                </div>
                <button className={styles.submit} type="submit" disabled={Boolean(pending)}>{pending === "login" && <span className={styles.spinner} aria-hidden="true" />}{pending === "login" ? "Signing in…" : "Sign in"}</button>
              </form>

              <div className={styles.feedback} aria-live="polite" aria-atomic="true">
                {error && (
                  <p className={styles.error} role="alert">
                    <span className={styles.feedbackIcon} aria-hidden="true">!</span>
                    <span>{error}</span>
                  </p>
                )}
                {notice && (
                  <p className={styles.success} role="status">
                    <span className={styles.successSpinner} aria-hidden="true" />
                    <span>{notice}</span>
                  </p>
                )}
              </div>

              {demoCredentials !== null && (
                <div className={styles.demo}>
                  <fieldset className={styles.roleFieldset} disabled={Boolean(pending)}>
                    <div className={styles.demoHeader}>
                      <legend>Quick demo access</legend>
                      <span className={styles.demoBadge}>Auto-fills credentials</span>
                    </div>
                    <div className={styles.roleGroup}>
                      {roles.map(role => <label key={role.id} className={styles.role} data-role={role.id}>
                        <input type="radio" name={`${uid}-demo-role`} value={role.id} checked={selectedRole === role.id} onChange={() => selectDemoRole(role.id)} />
                        <span className={styles.roleSurface}>
                          <span className={styles.roleIconWrap}><Icon name={role.icon} /></span>
                          <span className={styles.roleText}>
                            <span className={styles.roleName}>{role.name}</span>
                            <span className={styles.roleTag}>{role.tag}</span>
                          </span>
                        </span>
                      </label>)}
                    </div>
                  </fieldset>
                  <div className={styles.demoActionBar}>
                    <div className={styles.demoSelectedInfo}>
                      <span className={styles.demoDot} data-role={selectedRole} aria-hidden="true" />
                      <p>
                        <strong>{roles.find(r => r.id === selectedRole)?.name}</strong> workspace selected
                      </p>
                    </div>
                    <button type="button" className={styles.demoLaunch} onClick={handleDemo} disabled={Boolean(pending)}>
                      {pending === "demo" && <span className={styles.demoSpinner} aria-hidden="true" />}
                      <span>{pending === "demo" ? "Opening demo…" : "Launch demo →"}</span>
                    </button>
                  </div>
                </div>
              )}
              <p className={styles.security}><Icon name="lock" /><span>GymSmart ERP <span aria-hidden="true">·</span> Secure access</span></p>
            </div>
          </section>
        </main>
      </div>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={`${uid}-reset-title`} onClose={() => forgotRef.current?.focus()} onCancel={event => { if (resetBusy) event.preventDefault(); }} onClick={event => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeReset(); } }}>
        <button type="button" className={styles.closeButton} onClick={closeReset} disabled={resetBusy} aria-label="Close password reset"><Icon name="close" /></button>
        <div className={styles.dialogIcon}><Icon name={resetSent ? "check" : "lock"} /></div>
        <h2 id={`${uid}-reset-title`}>{resetSent ? "Check your inbox" : "Forgot your password?"}</h2>
        {resetSent ? <><p>If an account exists for this address, you&apos;ll receive a password reset link shortly.</p><button type="button" className={styles.submit} onClick={closeReset}>Back to sign in</button></> : <>
          <p>Enter your account email and we&apos;ll help you get back to your workspace.</p>
          <form onSubmit={handleReset} noValidate aria-busy={resetBusy}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-reset-email`}>Email address</label>
              <div className={styles.inputWrap} data-invalid={Boolean(resetError)}><Icon name="mail" /><input ref={resetEmailRef} id={`${uid}-reset-email`} type="email" name="email" autoComplete="email" inputMode="email" required placeholder="you@yourgym.com" value={resetEmail} onChange={event => { setResetEmail(event.target.value); setResetError(""); }} aria-invalid={Boolean(resetError)} aria-describedby={resetError ? `${uid}-reset-error` : undefined} /></div>
            </div>
            <div aria-live="polite">{resetError && <p className={styles.fieldError} id={`${uid}-reset-error`}>{resetError}</p>}</div>
            <button type="submit" className={styles.submit} disabled={resetBusy}>{resetBusy && <span className={styles.spinner} aria-hidden="true" />}{resetBusy ? "Sending…" : "Send reset link"}</button>
          </form>
        </>}
      </dialog>
    </div>
  );
}
