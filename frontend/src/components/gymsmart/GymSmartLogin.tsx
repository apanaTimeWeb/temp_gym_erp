"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import { env } from "@/config/env";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuthLoginUnsavedChangesGuard } from "@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginUnsavedChangesGuard";
import { AuthSessionConstants } from "@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessSessionConstants";
import { Icon } from "./Icons";
import { LoginSubmissionError, signIn, type DemoRole, type LoginInput } from "./auth";
import styles from "./GymSmartLogin.module.css";

type Props = {
  homeHref?: string;
  ribbonSrc?: string;
  showQuickAccess?: boolean;
  onSignIn?: (input: LoginInput) => Promise<void>;
  onDemoLogin?: (role: DemoRole) => Promise<void>;
};

const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MAX_LENGTH = 128;

// These public variables are exclusively for disposable accounts on an isolated local test backend.
// Never configure real account credentials or reuse these credentials outside development.
const QUICK_ACCESS_ACCOUNTS = [
  { role: "superadmin", labelKey: "DEMO.SUPERADMIN", email: process.env.NEXT_PUBLIC_DEV_SUPERADMIN_EMAIL, password: process.env.NEXT_PUBLIC_DEV_SUPERADMIN_PASSWORD },
  { role: "admin", labelKey: "DEMO.ADMIN", email: process.env.NEXT_PUBLIC_DEV_ADMIN_EMAIL, password: process.env.NEXT_PUBLIC_DEV_ADMIN_PASSWORD },
  { role: "manager", labelKey: "DEMO.MANAGER", email: process.env.NEXT_PUBLIC_DEV_MANAGER_EMAIL, password: process.env.NEXT_PUBLIC_DEV_MANAGER_PASSWORD },
  { role: "trainer", labelKey: "DEMO.TRAINER", email: process.env.NEXT_PUBLIC_DEV_TRAINER_EMAIL, password: process.env.NEXT_PUBLIC_DEV_TRAINER_PASSWORD },
] as const;

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function GymSmartLogin({
  homeHref = "/",
  ribbonSrc = "/images/gymsmart-ribbon.png",
  showQuickAccess = env.NODE_ENV !== "production" && env.NEXT_PUBLIC_AUTH_DEMO_MODE === "true",
  onSignIn = signIn,
  onDemoLogin,
}: Props) {
  const uid = useId();
  const t = useTranslations("AUTH_LOGIN");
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
  const quickAccessRoles = showQuickAccess ? QUICK_ACCESS_ACCOUNTS : [];

  useAuthLoginUnsavedChangesGuard(Boolean(email || password) && !pending);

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
      setError(t("QUICK_ACCESS_MISSING_CREDS"));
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
        setError(problem instanceof LoginSubmissionError ? problem.message : t("ERRORS.UNAVAILABLE"));
        submitting.current = false;
        setPending(false);
      }
      return;
    }
    fillQuickAccess(role);
  }

  function applySubmissionError(problem: unknown) {
    if (problem instanceof LoginSubmissionError && problem.validationErrors?.length) {
      const nextFieldErrors: typeof errors = {};
      for (const item of problem.validationErrors) {
        if (item.field === "email" && !nextFieldErrors.email) nextFieldErrors.email = item.message;
        if (item.field === "password" && !nextFieldErrors.password) nextFieldErrors.password = item.message;
      }
      if (nextFieldErrors.email || nextFieldErrors.password) {
        setErrors(nextFieldErrors);
        if (nextFieldErrors.email) emailRef.current?.focus();
        else if (nextFieldErrors.password) passwordRef.current?.focus();
      }
    }
    setError(problem instanceof LoginSubmissionError ? problem.message : t("ERRORS.UNAVAILABLE"));
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !navigator.onLine) return;
    const trimmedEmail = email.trim();
    const nextErrors: typeof errors = {};
    if (!trimmedEmail) nextErrors.email = t("VALIDATION.EMAIL_REQUIRED");
    else if (!isEmail(trimmedEmail) || trimmedEmail.length > EMAIL_MAX_LENGTH) nextErrors.email = t("VALIDATION.EMAIL_INVALID");
    if (!password) nextErrors.password = t("VALIDATION.PASSWORD_REQUIRED");
    else if (password.length < AuthSessionConstants.PASSWORD_MIN_LENGTH) nextErrors.password = t("VALIDATION.PASSWORD_MIN_LENGTH");
    setErrors(nextErrors);
    setError("");
    if (nextErrors.email) { emailRef.current?.focus(); return; }
    if (nextErrors.password) { passwordRef.current?.focus(); return; }
    submitting.current = true;
    setPending(true);
    setShowPassword(false);
    try {
      await onSignIn({ email: trimmedEmail, password, remember: false });
    } catch (problem) {
      applySubmissionError(problem);
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href={`#${uid}-signin`}>{t("SKIP_TO_SIGN_IN")}</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href={homeHref} className={styles.brand} aria-label={t("BRAND_HOME_ARIA")}>
            <Image src="/gym-brand-icon.svg" alt="" width={36} height={36} /><span>{t("BRAND")} <small>{t("BRAND_ERP_SUFFIX")}</small></span>
          </Link>
          <ThemeToggle />
        </header>

        <main className={styles.main}>
          <section className={styles.auth} id={`${uid}-signin`} aria-labelledby={`${uid}-welcome`} tabIndex={-1}>
            <div className={styles.authInner}>
              <div className={styles.authHeading}>
                <h1 id={`${uid}-welcome`}>{t("GYMSMART_SIGN_IN_TITLE")}</h1>
                <p>{t("GYMSMART_SIGN_IN_SUBTITLE")}</p>
              </div>
              <form data-testid="auth_login-form-root" className={styles.form} onSubmit={handleSignIn} noValidate aria-busy={pending}>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-email`}>{t("FORM_EMAIL_LABEL")}</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.email)}>
                    <Icon name="mail" />
                    <input ref={emailRef} data-testid="auth_login-form-email" id={`${uid}-email`} name="email" type="email" maxLength={EMAIL_MAX_LENGTH} autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required disabled={pending} value={email} onChange={event => { setEmail(event.target.value); setSelectedRole(null); setErrors(current => ({ ...current, email: undefined })); setError(""); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${uid}-email-error` : undefined} />
                  </div>
                  {errors.email && <p data-testid="auth_login-form-email-error" id={`${uid}-email-error`} className={styles.fieldError} role="alert">{errors.email}</p>}
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-password`}>{t("FORM_PASSWORD_LABEL")}</label>
                  <div className={styles.inputWrap} data-invalid={Boolean(errors.password)}>
                    <Icon name="lock" />
                    <input ref={passwordRef} data-testid="auth_login-form-password" id={`${uid}-password`} name="password" type={showPassword ? "text" : "password"} maxLength={PASSWORD_MAX_LENGTH} autoComplete="current-password" required disabled={pending} value={password} onChange={event => { setPassword(event.target.value); setSelectedRole(null); setErrors(current => ({ ...current, password: undefined })); setError(""); }} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? `${uid}-password-error` : undefined} />
                    <button data-testid="auth_login-form-password-toggle" className={styles.passwordToggle} type="button" disabled={pending} onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? t("HIDE_PASSWORD") : t("SHOW_PASSWORD")} aria-pressed={showPassword}><Icon name={showPassword ? "eye-off" : "eye"} /></button>
                  </div>
                  {errors.password && <p data-testid="auth_login-form-password-error" id={`${uid}-password-error`} className={styles.fieldError} role="alert">{errors.password}</p>}
                </div>
                {offline && <p className={styles.connectionError} role="status">{t("OFFLINE")}</p>}
                <div className={styles.feedback} aria-live="polite" aria-atomic="true">
                  {error && <p data-testid="auth_login-form-error" className={styles.error} role="alert">{error}</p>}
                </div>
                <button data-testid="auth_login-form-submit" className={styles.submit} type="submit" disabled={pending || offline}>{pending && <span className={styles.spinner} aria-hidden="true" />}{pending ? t("FORM_SUBMITTING") : t("FORM_SUBMIT")}</button>
                <div className="flex justify-end">
                  <Link href="/frontend_auth/auth_password_reset" data-testid="auth_login-forgot-password" className="min-h-11 inline-flex items-center px-1 rounded-md text-xs font-medium text-secondary hover:text-primary-text underline-offset-4 hover:underline motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    {t("GYMSMART_FORGOT_PASSWORD")}
                  </Link>
                </div>
                {quickAccessRoles.length > 0 && (
                  <section className={styles.quickAccess} aria-label={t("QUICK_ACCESS_ARIA")}>
                    <p className={styles.quickAccessLabel}>{t("QUICK_ACCESS_LABEL")} <span>{t("QUICK_ACCESS_DEV_BADGE")}</span></p>
                    <div className={styles.quickAccessRow}>
                      {quickAccessRoles.map(account => (
                        <button key={account.role} type="button" className={styles.quickAccessButton}
                          data-testid={`auth_login-autofill-${account.role}`} aria-pressed={selectedRole === account.role}
                          disabled={pending || offline} onClick={() => { void handleQuickAccess(account.role); }}>
                          {t(account.labelKey)}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </form>
              <p className={styles.security}>{t("GYMSMART_NEED_HELP")}</p>
            </div>
          </section>
          <section className={styles.story} data-testid="auth_login-hero" aria-labelledby={`${uid}-headline`}>
            <div className={styles.storyCopy}>
              <h2 className={styles.headline} id={`${uid}-headline`}>{t("GYMSMART_HEADLINE_PRIMARY")}<span className={styles.gradientText}>{t("GYMSMART_HEADLINE_SECONDARY")}</span></h2>
              <p className={styles.description}>{t("GYMSMART_DESCRIPTION")}</p>
            </div>
            <div className={styles.ribbon} aria-hidden="true">
              <Image src={ribbonSrc} width={2172} height={724} alt="" draggable={false} />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
