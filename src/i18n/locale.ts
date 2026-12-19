// Deployment-level locale, shared by the root document and request configuration.
// A new build is required to change this public preference; no auth or tenant data is involved.
export type AppLocale = 'en' | 'hi';

export function resolveAppLocale(value: string | undefined): AppLocale {
  if (value === undefined || value === '' || value === 'en') return 'en';
  if (value === 'hi') return 'hi';
  throw new Error('Unsupported NEXT_PUBLIC_APP_LOCALE; expected en or hi');
}

export const appLocale = resolveAppLocale(process.env.NEXT_PUBLIC_APP_LOCALE);
export const appTimeZone = 'Asia/Kolkata' as const;
