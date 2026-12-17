# Theme Contract — `system_ops_overview`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, behavior, and status-to-semantic-token mapping; it must not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities detected in leaf UI source
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-floating` -> `--bg-floating`
- `bg-info-bg` -> `--info-bg`
- `bg-primary` -> `--primary`
- `bg-primary-hover` -> `--primary-hover`
- `bg-primary-subtle` -> `--primary-subtle`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg` -> `--success-bg`
- `bg-surface-highlight` -> `--surface-highlight`
- `bg-surface-hover` -> `--surface-hover`
- `bg-warning-bg` -> `--warning-bg`
- `border-border` -> `--border`
- `border-border-focus` -> `--border-focus`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger-text` -> `--danger-text`
- `text-info-text` -> `--info-text`
- `text-on-primary` -> `--text-on-primary`
- `text-primary-text` -> `--primary-text`
- `text-success-text` -> `--success-text`
- `text-text-primary` -> `--text-primary`
- `text-text-secondary` -> `--text-secondary`
- `text-warning-text` -> `--warning-text`

## Responsive contract
- Observed responsive breakpoints: `sm`, `md`, `xl` (`1 -> 2 -> 4` KPI/operational navigation card grid across `320px`–`1920px`).
- All cards fill full height cleanly (`h-full`) with truncated badge content inside `Tooltip` and non-shrinking action labels.

## Accessibility and interaction contract
- WCAG 2.2 AA contrast, keyboard operation, `focus-visible:ring-focus-ring`, `min-h-11` interactive targets, `<h1>` landmarks on overview, `error.tsx`, and `not-found.tsx`.
- `motion-safe:` prefixes with token durations (`duration-base`) and `size={18} strokeWidth={2}` Lucide icons.

## Forbidden visual patterns
- Zero inline `style={{...}}`, raw hex/RGB colors, arbitrary pixel/font brackets (`h-[2px]`), raw Tailwind palette scales (`blue-*`), opacity modifiers (`white/10`, `blue-500/35`), or hero gradients inside ERP views.
