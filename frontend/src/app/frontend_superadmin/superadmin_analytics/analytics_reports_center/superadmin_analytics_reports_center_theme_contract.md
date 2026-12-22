# Theme Contract — `analytics_reports_center`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and `src/app/globals.css` (`@theme inline`).
- This module owns its business labels, data visualizations (`CHART_COLORS`), icon choices (`lucide-react`), and status-to-semantic-token mapping; it never promotes business UI into `src/components/ui/`.
- Security/privacy, server-authoritative data contracts, and WCAG 2.2 AA compliance take precedence over decorative styling.

## Exact semantic token utilities used in `analytics_reports_center` TSX
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-input` -> `--bg-input`
- `bg-page` -> `--bg-page`
- `bg-primary` -> `--primary`
- `bg-primary-hover` -> `--primary-hover`
- `bg-primary-subtle` -> `--primary-subtle`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg` -> `--success-bg`
- `bg-surface-hover` -> `--surface-hover`
- `bg-surface-subtle` -> `--surface-subtle`
- `border-border` -> `--border`
- `border-border-focus` -> `--color-border-focus`
- `border-border-input` -> `--color-border-input`
- `ring-focus-ring` -> `--color-focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger` -> `--danger`
- `text-danger-text` -> `--color-danger-text`
- `text-on-primary` -> `--text-on-primary`
- `text-primary` -> `--primary`
- `text-success` -> `--success`
- `text-success-text` -> `--color-success-text`
- `text-text-primary` -> `--color-text-primary`
- `text-text-secondary` -> `--color-text-secondary`

## Responsive contract
- Verified breakpoints: `sm` (`640px`), `md` (`768px`), `lg` (`1024px`) spanning `320px` to `1920px`.
- Mobile (`<768px`, `md:hidden`): Revenue breakdown renders as single-column semantic cards (`<dl>/<dt>/<dd>`) with zero horizontal scroll.
- Desktop (`>=768px`, `hidden md:block`): Semantic `<table>` with `<caption>`, `scope="col"` headers, `scope="row"` sticky period cell (`z-10`), and horizontal overflow safety (`overflow-x-auto`).

## Accessibility and interaction contract
- WCAG 2.2 AA contrast, semantic headings (`<h1>` once per route), keyboard navigation, and visible focus rings (`ring-focus-ring`).
- All interactive controls meet `min-h-11` (`44px`) touch targets with uniform Lucide icons (`size={18} strokeWidth={2}`) and `aria-hidden="true"` on decorative glyphs.
- Motion respects `prefers-reduced-motion` via `motion-safe:`.

## Forbidden visual patterns
- Zero inline `style={{...}}`, raw hex/RGB classes (`#0E2438`, `#FF5A1F`), `bg-slate-*`, arbitrary pixel utilities (`h-[2px]`, `text-[11px]`), or semantic opacity modifiers (`/10`, `/15`, `/25`, `/35`).
- Zero multi-stop dark decorative card gradients on authenticated ERP surfaces.
