# Manager Settings — Settings Management Theme Contract

## Leaf styling boundary
The Tier3 root renders no independent business UI. Styling ownership belongs to `manager_dashboard/business_settings/`.

## Semantic design rules
- Use approved semantic design tokens rather than raw hex/RGB/HSL or arbitrary palette values.
- Keep visible keyboard focus and accessible labels; honor reduced-motion preferences.
- Preserve responsive behavior at 320, 375, 425, 768, 1024, 1440 and 1920 CSS-pixel widths.
- Do not introduce inline styles or rely on unverified global host token behavior.

# Manager Settings Module Theme Contract

This contract belongs only to `src/app/frontend_manager/manager_dashboard/business_settings`. It records the exact global semantic theme variables consumed by the current implementation. The global design system remains the visual source of truth.

## Consumed Global Semantic Tokens

| CSS Variable | Current Usage |
| --- | --- |
| `--bg-card` | card/panel surface |
| `--bg-input` | input surface |
| `--bg-overlay` | dialog/drawer surface |
| `--bg-page` | page surface |
| `--border` | standard borders/dividers |
| `--danger-bg` | subtle danger surface |
| `--danger-text` | danger text |
| `--focus-ring` | keyboard focus ring |
| `--primary` | primary brand/active controls |
| `--primary-hover` | primary hover state |
| `--shadow-card` | card elevation |
| `--shadow-dialog` | dialog elevation |
| `--skeleton-base` | skeleton base |
| `--skeleton-highlight` | skeleton highlight |
| `--surface-hover` | interactive hover surface |
| `--text-on-primary` | text on solid primary |
| `--text-primary` | primary text |
| `--text-secondary` | secondary text/labels |

## Binding Rules

- No raw hex colors, arbitrary Tailwind color values, or raw RGBA colors may be introduced into module JSX.
- Semantic background opacity modifiers such as `bg-success/10` and `bg-primary/20` are forbidden.
- Solid semantic backgrounds require the appropriate documented on-color; otherwise use the subtle `*-bg` variant.
- Feature-specific business status mappings remain local to this feature.
- No feature-local CSS variable is defined by this module unless explicitly documented here.

## Portability

When this feature is copied to another compatible application, define the listed semantic variables through that application's canonical global theme stylesheet and preserve the same semantic meanings.

## Additional Consumed Global Tokens (Deep Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--font-size-page-title` | page title typography |
## Additional Consumed Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--danger` | Solid danger border/outline color |
| `--info` | Notice banner border |
| `--info-bg` | Notice banner surface |
| `--info-text` | Notice banner icon/heading |
| `--warning` | Static subscription placeholder notice border |
| `--warning-bg` | Static subscription placeholder notice surface |
| `--warning-text` | Static subscription placeholder notice icon/text |
| `--success` | License active badge border |
| `--success-bg` | License active badge surface |
| `--success-text` | License active badge and SLA text |
| `--primary-subtle` | Tier badge surface |
| `--primary-text` | Active tab and section icon color |

Header accent bar uses solid `bg-primary` (gradients removed in authenticated ERP).

## Additional Consumed Motion Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
