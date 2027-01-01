# Theme Contract — `audit_compliance_dashboard`

## Ownership and precedence
- Semantic colors, typography, surfaces, radius, shadows, focus rings, and base primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and `src/app/globals.css` (`@theme inline`).
- This module owns Tax & Compliance labels, metric card tones (`success`, `warning`, `danger`), status badge tokens (`bg-success-bg text-success-text`, `bg-warning-bg text-warning-text`, `bg-danger-bg text-danger-text`), and header badge accent (`bg-purple-bg text-purple-text`).

## Exact semantic token utilities used in TSX
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-floating` -> `--bg-floating`
- `bg-info-bg` -> `--info-bg`
- `bg-input` -> `--bg-input`
- `bg-primary`, `bg-primary-hover` -> `--primary`, `--primary-hover`
- `bg-purple-bg`, `text-purple-text` -> `--purple-bg`, `--purple-text`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg`, `text-success`, `text-success-text` -> `--success-bg`, `--success`, `--success-text`
- `bg-surface-hover`, `bg-surface-zebra` -> `--surface-hover`, `--surface-zebra`
- `bg-warning-bg`, `text-warning-text` -> `--warning-bg`, `--warning-text`
- `border-border` -> `--border`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger`, `text-danger-text` -> `--danger`, `--danger-text`
- `text-info` -> `--info`
- `text-on-primary` -> `--text-on-primary`
- `text-text-primary`, `text-text-secondary` -> `--text-primary`, `--text-secondary`

## Responsive contract (`320px`–`1920px`)
- Summary metric cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- Documents panel: `<768px` (`md:hidden`) renders stacked `<article>` cards with interactive toggle + `<dl>`; `>=768px` (`hidden md:block`) renders accessible `<table>` with `<caption>`, `scope="col"`, `scope="row"`, and sticky start column (`z-10`).

## Forbidden visual patterns
- Zero raw hex colors, dark decorative gradients, `bg-slate-*`, arbitrary pixel utilities (`h-[2px]`, `text-[11px]`), or semantic opacity modifiers (`/10`, `/15`, `/35`).
