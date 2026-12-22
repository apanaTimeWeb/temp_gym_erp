# Theme Contract — `global_audit_overview`

## Ownership and precedence
- Semantic colors, typography, surfaces, radius, shadows, focus rings, and UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and `src/app/globals.css` (`@theme inline`).
- Severity badges consume solid semantic tokens (`bg-danger text-on-danger`, `bg-warning text-on-warning`, `bg-primary-subtle text-primary`) with uniform `size={18} strokeWidth={2}` Lucide icons.

## Exact semantic token utilities used in TSX
- `bg-card` -> `--bg-card`
- `bg-danger`, `text-on-danger` -> `--danger`, `--text-on-danger`
- `bg-danger-bg`, `text-danger-text` -> `--danger-bg`, `--danger-text`
- `bg-floating` -> `--bg-floating`
- `bg-input` -> `--bg-input`
- `bg-primary`, `bg-primary-hover`, `text-on-primary` -> `--primary`, `--primary-hover`, `--text-on-primary`
- `bg-primary-subtle`, `text-primary` -> `--primary-subtle`, `--primary`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-surface-hover`, `bg-surface-zebra` -> `--surface-hover`, `--surface-zebra`
- `bg-warning`, `text-on-warning` -> `--warning`, `--text-on-warning`
- `border-border`, `border-border-focus`, `border-border-input` -> `--border`, `--border-focus`, `--border-input`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-text-primary`, `text-text-secondary` -> `--text-primary`, `--text-secondary`

## Responsive contract (`320px`–`1920px`)
- Mobile (`<768px`, `md:hidden`): Renders stacked `<article>` log cards with severity badge, copyable resource/IP triggers, and actor/IP `<dl>` pairs without horizontal scroll.
- Desktop (`>=768px`, `hidden md:block`): Renders accessible `<table>` with `<caption>`, `scope="col"`, `scope="row"`, and sticky timestamp column (`bg-surface-zebra` / `bg-card`, `z-10`).

## Forbidden visual patterns
- Zero raw hex values, dark decorative gradients, `bg-slate-*`, `text-white`, arbitrary brackets (`h-[2px]`, `text-[11px]`), inline `style={{}}`, or semantic opacity modifiers.
