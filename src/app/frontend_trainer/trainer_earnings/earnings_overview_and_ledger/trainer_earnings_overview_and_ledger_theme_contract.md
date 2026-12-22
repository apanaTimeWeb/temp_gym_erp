# Trainer earnings_overview_and_ledger — Theme Contract

Global `globals.css` remains the single design-token source. This submodule consumes semantic Tailwind v4 tokens (`bg-page`, `bg-card`, `bg-header`, `bg-input`, `bg-overlay`, `bg-popover`, `bg-surface-highlight`, `bg-surface-hover`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-danger`, `border-border`, `border-border-input`, `border-danger`, `bg-danger`, `bg-danger-bg`, `text-danger-text`, `bg-warning-bg`, `text-warning-text`, `bg-info-bg`, `text-info-text`, `bg-success-bg`, `text-success-text`, `bg-primary-subtle`, `bg-skeleton-base`, `bg-skeleton-highlight`, and `focus-visible:ring-focus-ring`). Dark palette is default luxury gold/soft black; light mode works through tokens. No hardcoded raw colors or arbitrary z-index values (`z-10` sticky table header, `z-30` modals, `z-40` tooltip).

## Verified consumed-token inventory

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` / `bg-header` / `bg-input` / `bg-page` | `--bg-card` / `--bg-header` / `--bg-input` / `--bg-page` |
| `bg-danger` / `bg-danger-bg` | `--danger` / `--danger-bg` |
| `bg-info-bg` / `bg-success-bg` / `bg-warning-bg` | `--info-bg` / `--success-bg` / `--warning-bg` |
| `bg-overlay` / `bg-popover` | `--bg-overlay` / `--bg-popover` |
| `bg-primary` / `bg-primary-hover` / `bg-primary-subtle` | `--primary` / `--primary-hover` / `--primary-subtle` |
| `bg-skeleton-base` / `bg-skeleton-highlight` | `--skeleton-base` / `--skeleton-highlight` |
| `bg-surface-highlight` / `bg-surface-hover` | `--surface-highlight` / `--surface-hover` |
| `border-border` / `border-border-hover` / `border-border-input` / `border-danger` | `--border` / `--border-hover` / `--border-input` / `--danger` |
| `shadow-card` / `shadow-dialog` / `shadow-popover` | `--shadow-card` / `--shadow-dialog` / `--shadow-popover` |
| `text-danger-text` / `text-info-text` / `text-success-text` / `text-warning-text` | `--danger-text` / `--info-text` / `--success-text` / `--warning-text` |
| `text-kpi` / `text-page-title` / `text-section-title` | `--font-size-kpi` / `--font-size-page-title` / `--font-size-section-title` |
| `text-on-danger` / `text-on-primary` | `--text-on-danger` / `--text-on-primary` |
| `text-primary` / `text-primary-text` | `--primary` / `--primary-text` |
| `text-text-primary` / `text-text-secondary` | `--text-primary` / `--text-secondary` |

Source-verified token compliance only; computed browser contrast, 7-width responsive matrix, and `axe-core` remain `DEFERRED_TO_HOST_RUNTIME`.
