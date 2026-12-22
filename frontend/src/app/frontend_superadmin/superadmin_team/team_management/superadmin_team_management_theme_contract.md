# Theme Contract — `team_management`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, behavior, and status-to-semantic-token mapping; it must not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities detected in leaf UI source
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-floating` -> `--bg-floating`
- `bg-input` -> `--bg-input`
- `bg-primary` -> `--primary`
- `bg-primary-hover` -> `--primary-hover`
- `bg-primary-subtle` -> `--primary-subtle`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg` -> `--success-bg`
- `bg-surface-hover` -> `--surface-hover`
- `bg-warning-bg` -> `--warning-bg`
- `border-border` -> `--border`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger-text` -> `--danger-text`
- `text-on-primary` -> `--text-on-primary`
- `text-page-title` -> `--font-size-page-title` (replaces sibling `.superadmin-page-title` CSS dependency on `PageHeader` & `error.tsx`)
- `text-primary-text` -> `--primary-text`
- `text-success-text` -> `--success-text`
- `text-text-primary` -> `--text-primary`
- `text-text-secondary` -> `--text-secondary`
- `text-warning-text` -> `--warning-text`

## Responsive contract
- Observed responsive breakpoints: `sm`, `md`, `lg`, `xl` (1-column card stack below `md` on Team Members table with `data-mobile-label` and `z-10` sticky start column at desktop).
- Role Groups and Alert Preferences split `1 -> 2` columns across `xl`, keeping `min-h-11` and `max-w-full` interactive targets and skeleton guards across `320px`–`1920px`.

## Accessibility and interaction contract
- WCAG 2.2 AA contrast, keyboard focus rings (`focus-visible:ring-focus-ring` + `ring-offset-page`), `<th scope="col">` table column headers, `<h1>` landmarks on main header, `error.tsx`, and `not-found.tsx`, `aria-labelledby` on section error boundaries, and `aria-busy` on pending save button.
- `motion-safe:` prefixes across transitions/animations with token durations (`duration-fast`, `duration-base`) and `size={18} strokeWidth={2}` Lucide icons.

## Forbidden visual patterns
- Zero inline `style={{...}}`, raw hex/RGB colors, arbitrary pixel/font brackets (`text-[11px]`, `h-[2px]`), raw Tailwind palette scales (`indigo-*`, `slate-*`), opacity modifiers (`white/10`, `bg-input/60`, `bg-indigo-500/15`), or hero gradients inside ERP views.
