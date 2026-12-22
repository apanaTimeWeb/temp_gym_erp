# Theme & UI Contract: superadmin_account_security

Preserves the application's Electric Orange primary (`#FF5A1F`) and Deep Obsidian dark surface palette via canonical CSS design tokens defined in `src/app/globals.css`. Zero hardcoded colors exist inside feature components.

## Token Mapping
- **Page & Card Surfaces:** `bg-card`, `border-border`, `shadow-card`
- **Typography:** `text-page-title` (H1), `text-section-title` (H2), `text-text-primary`, `text-text-secondary`, `text-primary-text` (action links)
- **Inputs:** `bg-input`, `border-border-input`, `focus:border-border-focus`, `border-danger-text` (invalid), `focus-visible:ring-focus-ring`, `ring-offset-page`
- **Primary Actions:** `bg-primary hover:bg-primary-hover text-on-primary`
- **Destructive Actions (Disable 2FA & Danger Alerts):** `bg-danger text-on-danger`, `bg-danger-bg text-danger-text border-danger-text`
- **Success States (Enable 2FA & Active Badge):** `bg-success text-on-success`, `bg-success-bg text-success-text`
- **Loading Skeletons:** `bg-skeleton-base motion-safe:animate-pulse`

## Touch Targets, Icons & Motion
- **Interactive Heights:** Primary buttons & form inputs enforce `min-h-11` (`44px`) and `max-w-full`; visibility toggle icon buttons enforce `min-w-11 min-h-11` (`44x44px`); submit buttons expose `aria-busy`.
- **Landmarks & Recovery:** `<h1>` (`text-page-title`) on `page`, `error`, and `not-found` routes; `useId()` `aria-labelledby` on section error boundary; `max-w-full` guards on fixed-width skeleton bars.
- **Icons (`lucide-react`):** `AlertTriangle`, `RefreshCcw`, `Eye`, `EyeOff`, `Loader2`, `ShieldCheck`, `ShieldOff` standardized at `size={18} strokeWidth={2}` with `aria-hidden="true"` inside labeled controls.
- **Motion:** Transitions and animations strictly guarded with `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-spin`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).
