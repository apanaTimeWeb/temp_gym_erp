# Theme & UI Contract: superadmin_analytics_dashboard

Preserves the application's Electric Orange primary accent and Deep Obsidian dark palette strictly via CSS semantic tokens from `src/app/globals.css`.

## Canonical Tokens Used
- **Surfaces:** `bg-card`, `bg-floating`, `bg-input`, `border-border`, `border-border-input`, `focus:border-border-focus`, `shadow-card`
- **Typography:** `text-page-title` (H1), `text-section-title` (H2/Charts), `text-kpi` (KPI & LTV/CAC), `text-text-primary`, `text-text-secondary`, `text-primary-text`
- **Semantic Accents & Status:** `bg-primary hover:bg-primary-hover text-on-primary`, `bg-primary-subtle text-primary-text`, `bg-success-bg text-success-text`, `bg-danger-bg text-danger-text border-danger-text`, `bg-warning-bg text-warning-text`, `ring-focus-ring`
- **Charts:** `CHART_COLORS` (`var(--color-primary)`, `var(--color-danger)`, `var(--color-secondary)`, `var(--color-border)`) + dynamic `dark`/`light` ApexCharts theme observer.

## Touch Targets, Icons & Motion
- **Touch Targets:** Date inputs, buttons, and recovery links enforce `min-h-11` (`44px`).
- **Icons (`lucide-react`):** `DollarSign`, `TrendingUp`, `ArrowDownRight`, `ArrowUp`, `ArrowDown`, `Users`, `Activity`, `Coins`, `BarChart3`, `AlertTriangle`, `RefreshCcw` uniform `size={18} strokeWidth={2}` with `aria-hidden="true"`.
- **Motion:** Strictly `motion-safe:` prefixed (`motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).
