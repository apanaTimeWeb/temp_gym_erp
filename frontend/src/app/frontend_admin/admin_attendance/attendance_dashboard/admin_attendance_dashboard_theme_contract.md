# Admin Attendance Dashboard — Theme Contract

## Ownership
This sub-module consumes global `@theme inline` semantic design tokens from `src/app/globals.css` with zero hardcoded hex, RGB, RGBA, `!important` overrides, or opacity modifiers.

## Semantic Tokens Consumed
- Surfaces: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-skeleton-base`, `bg-overlay-backdrop`
- Text & Accents: `text-text-primary`, `text-secondary`, `text-primary`, `text-primary-text`, `text-on-primary`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`
- Status Tokens: `bg-success-bg` + `text-success-text` + `border-success`, `bg-warning-bg` + `text-warning-text` + `border-warning`, `bg-danger-bg` + `text-danger-text` + `border-danger`, `bg-info-bg` + `text-info-text` + `border-info`
- Borders & Focus: `border-border`, `border-border-input`, `border-border-focus`, `ring-focus-ring`
- Charts: `--chart-primary`, `--text-secondary`, `--chart-grid` (via `AdminAttendanceDashboardChartThemeTokens.ts`)
- Typography & Elevation: `text-page-title`, `text-section-title`, `text-kpi`, `text-table-header`, `text-badge`, `shadow-card`, `shadow-popover`, `shadow-dialog`
- Motion: `motion-safe:duration-fast`, `motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:animate-spin`
