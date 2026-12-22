# Theme Contract — `superadmin_account_profile_overview`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` → Tailwind `@theme inline` mapping.
- This leaf owns its business labels, data presentation, icon choices, behavior, and status-to-semantic-token mapping; it does not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities consumed in leaf UI source
- `bg-card` → `--bg-card`
- `bg-danger-bg` → `--danger-bg`
- `bg-floating` → `--bg-floating`
- `bg-info-bg` → `--info-bg`
- `bg-input` → `--bg-input`
- `bg-primary` → `--primary` (paired with `text-on-primary`)
- `bg-primary-hover` → `--primary-hover`
- `bg-primary-subtle` → `--primary-subtle` (paired with `text-primary-text`)
- `bg-skeleton-base` → `--skeleton-base`
- `bg-success-bg` → `--success-bg` (paired with `text-success-text`)
- `bg-surface-highlight` → `--surface-highlight`
- `bg-surface-hover` → `--surface-hover`
- `border-border` → `--border`
- `border-border-focus` → `--border-focus`
- `border-border-input` → `--border-input` (WCAG 2.2 1.4.11 >= 3:1 control borders)
- `border-danger-text` → `--danger-text`
- `ring-focus-ring` / `ring-offset-page` → `--focus-ring` / `--bg-page`
- `shadow-card` → `--shadow-card`
- `text-danger-text` → `--danger-text`
- `text-info-text` → `--info-text`
- `text-on-primary` → `--text-on-primary`
- `text-page-title` → `--font-size-page-title` (clamp utility)
- `text-primary-text` → `--primary-text` (WCAG AA accessible brand accent text)
- `text-section-title` → `--font-size-section-title` (clamp utility)
- `text-success-text` → `--success-text`
- `text-text-primary` → `--text-primary`
- `text-text-secondary` → `--text-secondary`
- `duration-base` → `200ms` (always paired with `motion-safe:`)

## Responsive & Accessibility contract
- Verified responsive breakpoints in layout: mobile-first `<768px` (320px/375px/425px), `sm` (640px), `lg` (1024px+ 4-col grid), `min-w-0` flex/grid children, `max-w-full` skeleton/button guards, `break-words` / `break-all` for narrow viewports.
- All interactive buttons/links enforce `min-h-11` (>= 44px touch target), `focus-visible:ring-2 focus-visible:ring-focus-ring`, `aria-busy` on pending export action, `<h1>` landmarks on `page`, `error`, and `not-found` routes, `aria-labelledby` on section error boundaries, and `motion-safe:` animation guards.
- Zero inline `style={{...}}`, zero raw hex/RGB values, zero semantic opacity modifiers (`bg-success/10`), zero ERP dashboard hero gradients.
