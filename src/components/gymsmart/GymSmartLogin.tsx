"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Icon } from "./Icons";
import Image from "next/image";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signIn, type LoginInput } from "./auth";
import styles from "./GymSmartLogin.module.css";

type Props = {
  homeHref?: string;
  ribbonSrc?: string;
  onSignIn?: (input: LoginInput) => Promise<void>;
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function GymSmartLogin({
  homeHref = "/",
  ribbonSrc = "/images/gymsmart-ribbon.png",
  onSignIn = signIn,
}: Props) {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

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
    <div className={styles.page}>
      <a className={styles.skipLink} href={`#${uid}-signin`}>Skip to sign in</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a href={homeHref} className={styles.brand} aria-label="GymSmart home">
            <Image src="/gym-brand-icon.svg" alt="" width={40} height={40} /><span>GymSmart</span>
          </a>
          <ThemeToggle />
        </header>

        <main className={styles.main}>
          <section className={styles.story} data-testid="auth_login-hero" aria-labelledby={`${uid}-headline`}>
            <div className={styles.storyCopy}>
              <h2 className={styles.headline} id={`${uid}-headline`}>Your gym.<span className={styles.gradientText}>One workspace.</span></h2>
              <p className={styles.description}>Manage your daily operations, member relationships and team responsibilities.</p>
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
                <p>Enter your account credentials to continue.</p>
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
              <p className={styles.security}>Unable to sign in? Contact your account administrator.</p>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
