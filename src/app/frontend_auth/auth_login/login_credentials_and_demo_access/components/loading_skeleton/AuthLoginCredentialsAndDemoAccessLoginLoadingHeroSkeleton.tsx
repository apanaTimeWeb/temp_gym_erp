// RESPONSIBILITY: Renders only the desktop Login hero loading skeleton, matching the production hero geometry.
/**
 * Renders the structural hero-side loading skeleton for the public Login route.
 * @description Owns the desktop hero placeholder only; it contains no form or authentication state.
 * @dependencies Smart Gym 360 skeleton semantic tokens and motion-safe utilities.
 * @edge-case The hero remains desktop-only because the real Login hero is hidden below the documented `xl` desktop breakpoint.
 */
export default function AuthLoginLoadingHeroSkeleton() {
  return (
    <div data-testid="auth_login-loading_hero-skeleton" className="hidden flex-col gap-4 border-r border-border p-8 min-[821px]:flex" aria-hidden="true">
      <div className="h-12 w-64 max-w-full rounded bg-skeleton-highlight motion-safe:animate-pulse" />
      <div className="h-12 w-52 max-w-full rounded bg-skeleton-highlight motion-safe:animate-pulse" />
      <div className="h-4 w-80 max-w-full rounded bg-skeleton-highlight motion-safe:animate-pulse" />
      <div className="my-10 min-h-40 flex-1 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
    </div>
  );
}
