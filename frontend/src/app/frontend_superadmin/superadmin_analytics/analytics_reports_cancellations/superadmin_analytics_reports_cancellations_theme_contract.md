# Theme & UI Contract: superadmin_analytics_reports_cancellations

Preserves the application's Electric Orange primary accent and Deep Obsidian dark surface palette strictly via CSS semantic tokens from `src/app/globals.css`.

## Canonical Tokens Used
- **Surfaces:** `bg-card`, `bg-floating`, `bg-input`, `bg-surface-hover`, `border-border`, `border-border-input`, `focus:border-border-focus`, `shadow-card`
- **Typography:** `text-page-title` (H1), `text-section-title` (H2/Charts/Summary), `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`
- **Alerts & States:** `bg-danger-bg text-danger-text border-danger-text`, `bg-skeleton-base`, `ring-focus-ring`, `CHART_COLORS`

## Touch Targets, Icons & Motion
- **Touch Targets:** Inputs, selects, clear-search trigger, retry button, and navigation links enforce `min-h-11` (`44px`) and `min-w-11` (`44px`).
- **Icons (`lucide-react`):** `Search`, `X`, `FileBarChart`, `FileX`, `RotateCcw`, `AlertTriangle`, `RefreshCcw` standardized at `size={18} strokeWidth={2}` with `aria-hidden="true"`.
- **Motion:** Strictly `motion-safe:` prefixed (`motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).
