# Theme & UI Contract: superadmin_affiliates_payout_history

Preserves the application's Electric Orange primary accent and Deep Obsidian dark surface tokens via `src/app/globals.css`.

## Canonical Tokens Used
- **Surfaces:** `bg-card`, `bg-floating`, `bg-surface-hover`, `border-border`, `shadow-card`
- **Typography:** `text-page-title` (H1), `text-section-title`, `text-text-primary`, `text-text-secondary`, `text-primary-text`
- **Inputs:** `bg-input`, `border-border-input`, `focus:border-border-focus`, `focus-visible:ring-focus-ring`, `ring-offset-page`
- **Semantic Badges & Alerts:** `bg-success-bg text-success-text`, `bg-warning-bg text-warning-text`, `bg-danger-bg text-danger-text border-danger-text`
- **Skeletons:** `bg-skeleton-base motion-safe:animate-pulse`

## Touch Targets, Icons & Motion
- **Touch Targets:** Inputs, selects, clear buttons, and retry actions enforce `min-h-11` (`44px`) and `min-w-11` (`44px`).
- **Icons (`lucide-react`):** `History`, `ArrowLeft`, `Search`, `X`, `CheckCircle2`, `Clock`, `Loader2`, `RefreshCcw`, `AlertTriangle`, `RotateCcw` standardized at `size={18} strokeWidth={2}` with `aria-hidden="true"`.
- **Motion:** Strictly `motion-safe:` prefixed transitions and animations with `motion-safe:duration-base`.
