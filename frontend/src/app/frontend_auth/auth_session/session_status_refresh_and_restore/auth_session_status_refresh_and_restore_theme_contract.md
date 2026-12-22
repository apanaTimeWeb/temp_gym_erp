# auth_session_status_refresh_and_restore — semantic design contract

Global web source: WEB_FRONTEND_UI_UX_DESIGN(6).md; SMART GYM 360 dark-gold / Tailwind v4 semantic token system.

API-only submodule (zero UI rendered). Any future UI added here must consume semantic tokens (`bg-page`, `bg-card`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `bg-primary`, `text-on-primary`, `border-border`, `border-border-input`, `focus-visible:ring-focus-ring`) and meet WCAG 2.2 AA.

No business-specific styling in global primitives. Interactive UI (Login only) must meet WCAG 2.2 AA, mobile 320px, 44px minimum touch targets, reduced motion, keyboard focus and RTL/i18n expansion. No hardcoded JSX colors or opacity modifiers. Runtime inspection is not verified.
