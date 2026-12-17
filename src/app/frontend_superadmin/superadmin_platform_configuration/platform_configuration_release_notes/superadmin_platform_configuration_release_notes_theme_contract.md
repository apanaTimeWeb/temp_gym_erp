# Theme Contract — `platform_configuration_release_notes`

## Ownership and semantic tokens
- Global semantic surfaces, typography, radius, shadows, spacing, focus-ring visuals, and motion utilities are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and `globals.css`.
- Approved semantic utilities used in authored TSX:
  - `bg-card`, `bg-input`, `bg-floating`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-danger-bg`, `bg-success-bg`, `bg-warning-bg`, `bg-surface-hover`, `bg-skeleton-base`
  - `border-border`, `border-border-input`, `border-border-focus`, `border-danger-border`
  - `text-text-primary`, `text-text-secondary`, `text-text-muted`, `text-primary-text`, `text-on-primary`, `text-danger-text`, `text-success-text`, `text-warning-text`
  - `ring-focus-ring`, `shadow-card`
- Forbidden: raw hex/RGB colors, palette scale classes (`orange-*`, `emerald-*`, `slate-*`), dashboard gradients, inline `style={{}}`, opacity background modifiers (`bg-danger/10`).

## Responsive & Accessibility Contract
- Responsive single-column mobile (`< lg`) and `lg:grid-cols-3` desktop composition, >= 44px (`min-h-11 min-w-11`) interactive controls, RTL logical spacing, `motion-safe:` animations, WCAG 2.2 AA contrast and focus visibility.
