"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon } from "./Icons";
import { signIn, type LoginInput } from "./auth";
import styles from "./GymSmartLogin.module.css";

type Props = {
  homeHref?: string;
  ribbonSrc?: string;
  onSignIn?: (input: LoginInput) => Promise<void>;
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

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
  onSignIn = signIn,
}: Props) {
  const uid = useId();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gymsmart-theme");
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch { /* Optional preference. */ }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("gymsmart-theme", next); } catch { /* Optional preference. */ }
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const nextErrors: typeof errors = {};
    if (!isEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    setError("");
    if (nextErrors.email) { emailRef.current?.focus(); return; }
    if (nextErrors.password) { passwordRef.current?.focus(); return; }
    submitting.current = true;
    setPending(true);
    try {
      await onSignIn({ email: email.trim(), password, remember: false });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong. Please try again.");
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className={styles.page} data-theme={theme}>
      <a className={styles.skipLink} href={`#${uid}-signin`}>Skip to sign in</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a href={homeHref} className={styles.brand} aria-label="GymSmart home">
            <BrandMark /><span>GymSmart</span>
          </a>
          <button type="button" className={styles.themeButton} onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </header>

        <main className={styles.main}>
          <section className={styles.story} data-testid="auth_login-hero" aria-labelledby={`${uid}-headline`}>
            <div className={styles.storyCopy}>
              <h2 className={styles.headline} id={`${uid}-headline`}>Gym management,<span className={styles.gradientText}>simplified.</span></h2>
              <p className={styles.description}>Manage members, attendance, billing and your team in one workspace.</p>
            </div>
            <div className={styles.ribbon} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ribbonSrc} width="2172" height="724" alt="" draggable="false" />
            </div>
          </section>

          <section className={styles.auth} id={`${uid}-signin`} aria-labelledby={`${uid}-welcome`} tabIndex={-1}>
            <div className={styles.authInner}>
              <div className={styles.authHeading}>
                <h1 id={`${uid}-welcome`}>Sign in</h1>
                <p>Access your GymSmart workspace.</p>
              </div>
              <form data-testid="auth_login-form-root" className={styles.form} onSubmit={handleSignIn} noValidate aria-busy={pending}>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-email`}>Email address</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.email)}>
                    <Icon name="mail" />
                    <input ref={emailRef} data-testid="auth_login-form-email" id={`${uid}-email`} name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required disabled={pending} value={email} onChange={event => { setEmail(event.target.value); setErrors(current => ({ ...current, email: undefined })); setError(""); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${uid}-email-error` : undefined} />
                  </div>
                  {errors.email && <p data-testid="auth_login-form-email-error" id={`${uid}-email-error`} className={styles.fieldError}>{errors.email}</p>}
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-password`}>Password</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.password)}>
                    <Icon name="lock" />
                    <input ref={passwordRef} data-testid="auth_login-form-password" id={`${uid}-password`} name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required disabled={pending} value={password} onChange={event => { setPassword(event.target.value); setErrors(current => ({ ...current, password: undefined })); setError(""); }} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? `${uid}-password-error` : undefined} />
                    <button data-testid="auth_login-form-password-toggle" className={styles.passwordToggle} type="button" disabled={pending} onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eye-off" : "eye"} /></button>
                  </div>
                  {errors.password && <p data-testid="auth_login-form-password-error" id={`${uid}-password-error`} className={styles.fieldError}>{errors.password}</p>}
                </div>
                <button data-testid="auth_login-form-submit" className={styles.submit} type="submit" disabled={pending}>{pending && <span className={styles.spinner} aria-hidden="true" />}{pending ? "Signing in…" : "Sign in"}</button>
              </form>
              <div className={styles.feedback} aria-live="polite" aria-atomic="true">
                {error && <p className={styles.error} role="alert">{error}</p>}
              </div>
              <p className={styles.security}>Need help signing in? Contact your gym administrator.</p>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
