# Theme Contract — `analytics_reports_health`

## Ownership and precedence
- Semantic colors, typography, surfaces, spacing, focus rings, and base primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and `src/app/globals.css` (`@theme inline`).
- This module owns Tenant Health business labels, SVG progress geometry (`fill-success`, `fill-primary`, `fill-warning`, `fill-danger`), payment status icon semantics (`CheckCircle2`, `AlertTriangle`, `XCircle`), and WCAG 2.2 AA presentation without modifying global primitives.

## Exact semantic token utilities used in TSX
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-input` -> `--bg-input`
- `bg-primary` -> `--primary`
- `bg-primary-hover` -> `--primary-hover`
- `bg-primary-subtle` -> `--primary-subtle`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg` -> `--success-bg`
- `bg-surface-hover` -> `--surface-hover`
- `bg-surface-zebra` -> `--surface-zebra`
- `bg-warning-bg` -> `--warning-bg`
- `border-border` -> `--border`
- `border-border-focus` -> `--border-focus`
- `border-border-input` -> `--border-input`
- `fill-danger` -> `--danger`
- `fill-primary` -> `--primary`
- `fill-success` -> `--success`
- `fill-warning` -> `--warning`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger`, `text-danger-text` -> `--danger`, `--danger-text`
- `text-on-primary` -> `--text-on-primary`
- `text-primary`, `text-primary-text` -> `--primary`, `--primary-text`
- `text-success-text` -> `--success-text`
- `text-text-primary` -> `--text-primary`
- `text-text-secondary` -> `--text-secondary`
- `text-warning-text` -> `--warning-text`

## Responsive contract
- Verified across `320px`–`1920px` (`sm`, `md`, `lg` breakpoints).
- Mobile (`<768px`, `md:hidden`): Renders `SuperadminAnalyticsReportsHealthMobileCard` stack using semantic `<dl>` grids and zero horizontal overflow.
- Desktop (`>=768px`, `hidden md:block`): Semantic `<table>` with `<caption>`, `scope="col"` headers, sticky `scope="row"` gym column (`bg-surface-zebra` / `bg-card`), and `overflow-x-auto`.

## Accessibility & Motion
- Single `<h1>`, `min-h-11` (`44px`) touch targets, `size={18} strokeWidth={2}` uniform Lucide icons, `aria-hidden="true"` on status icons, `motion-safe:` on all animations/transitions.

## Forbidden visual patterns
- Zero raw hex values, RGB literals, arbitrary brackets (`h-[2px]`, `text-[11px]`), `bg-slate-*`, dark decorative gradients, inline `style={{}}`, or semantic opacity modifiers (`/10`, `/25`, `/35`).
