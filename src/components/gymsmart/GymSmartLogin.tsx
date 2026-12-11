"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon } from "./Icons";
import Image from "next/image";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signIn, type DemoRole, type LoginInput } from "./auth";
import { AuthSessionConstants } from "@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessSessionConstants";
import styles from "./GymSmartLogin.module.css";

type Props = {
  homeHref?: string;
  ribbonSrc?: string;
  onSignIn?: (input: LoginInput) => Promise<void>;
  onDemoLogin?: (role: DemoRole) => Promise<void>;
};

// These public variables are exclusively for disposable accounts on an isolated local test backend.
 // Never configure real account credentials or reuse these credentials outside development.
const quickAccessRoles = process.env.NODE_ENV === "development" ? [
  { role: "superadmin", label: "Superadmin", email: process.env.NEXT_PUBLIC_DEV_SUPERADMIN_EMAIL, password: process.env.NEXT_PUBLIC_DEV_SUPERADMIN_PASSWORD },
  { role: "admin", label: "Admin", email: process.env.NEXT_PUBLIC_DEV_ADMIN_EMAIL, password: process.env.NEXT_PUBLIC_DEV_ADMIN_PASSWORD },
  { role: "manager", label: "Manager", email: process.env.NEXT_PUBLIC_DEV_MANAGER_EMAIL, password: process.env.NEXT_PUBLIC_DEV_MANAGER_PASSWORD },
  { role: "trainer", label: "Trainer", email: process.env.NEXT_PUBLIC_DEV_TRAINER_EMAIL, password: process.env.NEXT_PUBLIC_DEV_TRAINER_PASSWORD },
] as const : [];

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function GymSmartLogin({
  homeHref = "/",
  ribbonSrc = "/images/gymsmart-ribbon.png",
  onSignIn = signIn,
  onDemoLogin,
}: Props) {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [offline, setOffline] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState<DemoRole | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  function fillQuickAccess(role: DemoRole) {
    const account = quickAccessRoles.find(item => item.role === role);
    if (!account?.email || !account.password) {
      setError("Local test credentials for this role are not configured.");
      return;
    }
    setEmail(account.email);
    setPassword(account.password);
    setShowPassword(false);
    setErrors({});
    setError("");
    setSelectedRole(role);
  }

  async function handleQuickAccess(role: DemoRole) {
    if (submitting.current || !navigator.onLine) return;
    setErrors({});
    setError("");
    setSelectedRole(role);
    if (onDemoLogin) {
      submitting.current = true;
      setPending(true);
      setShowPassword(false);
      try {
        await onDemoLogin(role);
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : "Something went wrong. Please try again.");
        submitting.current = false;
        setPending(false);
      }
      return;
    }
    fillQuickAccess(role);
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !navigator.onLine) return;
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!isEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    else if (password.length < AuthSessionConstants.PASSWORD_MIN_LENGTH) nextErrors.password = `Password must be at least ${AuthSessionConstants.PASSWORD_MIN_LENGTH} characters.`;
    setErrors(nextErrors);
    setError("");
    if (nextErrors.email) { emailRef.current?.focus(); return; }
    if (nextErrors.password) { passwordRef.current?.focus(); return; }
    submitting.current = true;
    setPending(true);
    setShowPassword(false);
    try {
      await onSignIn({ email: email.trim(), password, remember: false });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong. Please try again.");
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href={`#${uid}-signin`}>Skip to sign in</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a href={homeHref} className={styles.brand} aria-label="GymSmart home">
            <Image src="/gym-brand-icon.svg" alt="" width={36} height={36} /><span>GymSmart <small>360 ERP</small></span>
          </a>
          <ThemeToggle />
        </header>

        <main className={styles.main}>
          <section className={styles.auth} id={`${uid}-signin`} aria-labelledby={`${uid}-welcome`} tabIndex={-1}>
            <div className={styles.authInner}>
              <div className={styles.authHeading}>
                <h1 id={`${uid}-welcome`}>Sign in</h1>
                <p>Enter your account email and password.</p>
              </div>
              <form data-testid="auth_login-form-root" className={styles.form} onSubmit={handleSignIn} noValidate aria-busy={pending}>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-email`}>Email address</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.email)}>
                    <Icon name="mail" />
                    <input ref={emailRef} data-testid="auth_login-form-email" id={`${uid}-email`} name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required disabled={pending} value={email} onChange={event => { setEmail(event.target.value); setSelectedRole(null); setErrors(current => ({ ...current, email: undefined })); setError(""); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${uid}-email-error` : undefined} />
                  </div>
                  {errors.email && <p data-testid="auth_login-form-email-error" id={`${uid}-email-error`} className={styles.fieldError} role="alert">{errors.email}</p>}
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-password`}>Password</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.password)}>
                    <Icon name="lock" />
                    <input ref={passwordRef} data-testid="auth_login-form-password" id={`${uid}-password`} name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required disabled={pending} value={password} onChange={event => { setPassword(event.target.value); setSelectedRole(null); setErrors(current => ({ ...current, password: undefined })); setError(""); }} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? `${uid}-password-error` : undefined} />
                    <button data-testid="auth_login-form-password-toggle" className={styles.passwordToggle} type="button" disabled={pending} onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eye-off" : "eye"} /></button>
                  </div>
                  {errors.password && <p data-testid="auth_login-form-password-error" id={`${uid}-password-error`} className={styles.fieldError} role="alert">{errors.password}</p>}
                </div>
                {offline && <p className={styles.connectionError} role="status">You are offline. Reconnect to sign in.</p>}
                <div className={styles.feedback} aria-live="polite" aria-atomic="true">
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
                <button data-testid="auth_login-form-submit" className={styles.submit} type="submit" disabled={pending || offline}>{pending && <span className={styles.spinner} aria-hidden="true" />}{pending ? "Signing in…" : "Sign in"}</button>
                {quickAccessRoles.length > 0 && (
                  <section className={styles.quickAccess} aria-label="Quick access for local development">
                    <p className={styles.quickAccessLabel}>Quick access <span>· Development only</span></p>
                    <div className={styles.quickAccessRow}>
                      {quickAccessRoles.map(account => (
                        <button key={account.role} type="button" className={styles.quickAccessButton}
                          data-testid={`auth_login-autofill-${account.role}`} aria-pressed={selectedRole === account.role}
                          disabled={pending || offline} onClick={() => { void handleQuickAccess(account.role); }}>
                          {account.label}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </form>
              <p className={styles.security}>Need help accessing your account? Contact your administrator.</p>
            </div>
          </section>
          <section className={styles.story} data-testid="auth_login-hero" aria-labelledby={`${uid}-headline`}>
            <div className={styles.storyCopy}>
              <h2 className={styles.headline} id={`${uid}-headline`}>Gym operations.<span className={styles.gradientText}>One workspace.</span></h2>
              <p className={styles.description}>For gym owners, operations teams, trainers and platform staff.</p>
            </div>
            <div className={styles.ribbon} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ribbonSrc} width="2172" height="724" alt="" draggable="false" />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
