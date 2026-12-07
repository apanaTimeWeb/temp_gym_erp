// RESPONSIBILITY: Renders only the Login form-side loading skeleton, matching the production form and header geometry.
/**
 * Renders the structural form-side loading skeleton for the public Login route.
 * @description Owns the mobile-visible and desktop form placeholder only; it contains no authentication state.
 * @dependencies Smart Gym 360 skeleton semantic tokens and motion-safe utilities.
 * @edge-case The same form skeleton remains usable at narrow mobile widths.
 */
export default function AuthLoginLoadingFormSkeleton() {
  return (
    <div data-testid="auth_login-loading_form-skeleton" className="flex w-full min-w-0 items-center justify-center min-[821px]:px-6">
      <div className="w-full max-w-[384px] space-y-3" aria-hidden="true">
        <div className="h-7 w-28 rounded bg-skeleton-highlight motion-safe:animate-pulse" />
        <div className="h-4 w-56 max-w-full rounded bg-skeleton-highlight motion-safe:animate-pulse" />
        {[0, 1].map((field) => (
          <div key={field} className="space-y-2">
            <div className="h-4 w-24 rounded bg-skeleton-highlight motion-safe:animate-pulse" />
            <div className="h-11 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
          </div>
        ))}
        <div className="h-11 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
        <div className="h-4 w-64 max-w-full rounded bg-skeleton-highlight motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
