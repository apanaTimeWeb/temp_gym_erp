'use client';
// RESPONSIBILITY: Role-level Next.js App Router error boundary for frontend_superadmin; delegates to the sanitized shell route error surface.
import SuperadminPlatformShellLayoutRouteError from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutRouteError';

interface SuperadminRoleErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  retry?: () => void;
}

/**
 * @description Catches uncaught runtime errors inside frontend_superadmin segments that lack a closer error boundary (such as domain layouts).
 * @dependencies Composes SuperadminPlatformShellLayoutRouteError so error metadata is sanitized and copy stays localized in EN/HI.
 * @edge-case Prefers Next.js 16 retry() when provided to re-fetch and re-render the failing segment, falling back to reset().
 */
export default function SuperadminRoleError({ error, reset, retry }: SuperadminRoleErrorProps) {
  const safeError = error instanceof Error ? error : new Error('Unknown route error');
  return <SuperadminPlatformShellLayoutRouteError error={safeError} reset={retry ?? reset} />;
}
