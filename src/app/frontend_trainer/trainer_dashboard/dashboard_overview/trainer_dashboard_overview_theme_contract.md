# Trainer Dashboard Overview — Theme Contract

## Source and ownership

Canonical source: `WEB_FRONTEND_UI_UX_DESIGN.md` via application `globals.css` semantic tokens. Feature style classes must consume the global mapped semantic utilities; this leaf must not define a global business theme.

## Existing Dashboard token inventory

- `--bg-card`
- `--bg-input`
- `--bg-page`
- `--border`
- `--border-focus`
- `--border-input`
- `--chart-grid`
- `--chart-primary`
- `--chart-secondary`
- `--danger`
- `--danger-bg`
- `--danger-text`
- `--focus-ring`
- `--info`
- `--info-bg`
- `--info-text`
- `--primary`
- `--primary-hover`
- `--primary-subtle`
- `--primary-text`
- `--purple-bg`
- `--purple-text`
- `--shadow-card`
- `--shadow-dialog`
- `--skeleton-base`
- `--skeleton-highlight`
- `--success`
- `--success-bg`
- `--success-text`
- `--surface-highlight`
- `--surface-hover`
- `--text-on-danger`
- `--text-on-primary`
- `--text-primary`
- `--text-secondary`
- `--warning`
- `--warning-bg`
- `--warning-text`

## Rules

- Default luxury gold + dark mode; authorized light-mode tokens in global CSS only.
- Semantic `bg-card`, `bg-page`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `border-border`, `border-border-input`, `bg-success-bg`, `text-success-text`, `bg-danger-bg`, `text-danger-text`, and `text-on-*` contrast pairing; no hardcoded HEX/RGB, no arbitrary token utilities, and no semantic opacity modifiers.
- Maintain WCAG 2.2 AA focus (`focus-visible:ring-focus-ring`), 44px touch targets, and reduced-motion (`motion-safe:`) semantics.
- Source-verified token compliance only; computed browser contrast, 7-width responsive matrix, and `axe-core` remain `DEFERRED_TO_HOST_RUNTIME`.

## Verified consumed-token inventory

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` | `--bg-card` |
| `bg-danger` / `bg-danger-bg` | `--danger` / `--danger-bg` |
| `bg-info` / `bg-info-bg` | `--info` / `--info-bg` |
| `bg-input` | `--bg-input` |
| `bg-page` | `--bg-page` |
| `bg-primary` / `bg-primary-hover` / `bg-primary-subtle` | `--primary` / `--primary-hover` / `--primary-subtle` |
| `bg-purple-bg` | `--purple-bg` |
| `bg-skeleton-base` / `bg-skeleton-highlight` | `--skeleton-base` / `--skeleton-highlight` |
| `bg-success` / `bg-success-bg` | `--success` / `--success-bg` |
| `bg-surface-highlight` / `bg-surface-hover` | `--surface-highlight` / `--surface-hover` |
| `bg-warning` / `bg-warning-bg` | `--warning` / `--warning-bg` |
| `border-border` / `border-border-hover` / `border-border-input` / `border-danger` | `--border` / `--border-hover` / `--border-input` / `--danger` |
| `shadow-card` / `shadow-dialog` | `--shadow-card` / `--shadow-dialog` |
| `text-danger-text` / `text-info` / `text-info-text` | `--danger-text` / `--info` / `--info-text` |
| `text-kpi` / `text-page-title` / `text-section-title` | `--font-size-kpi` / `--font-size-page-title` / `--font-size-section-title` |
| `text-on-danger` / `text-on-primary` | `--text-on-danger` / `--text-on-primary` |
| `text-primary` / `text-primary-text` | `--primary` / `--primary-text` |
| `text-purple-text` | `--purple-text` |
| `text-success` / `text-success-text` | `--success` / `--success-text` |
| `text-text-primary` / `text-text-secondary` | `--text-primary` / `--text-secondary` |
| `text-warning` / `text-warning-text` | `--warning` / `--warning-text` |

Direct CSS custom-property references (ApexCharts config): `--chart-grid`, `--chart-primary`, `--text-secondary`.
