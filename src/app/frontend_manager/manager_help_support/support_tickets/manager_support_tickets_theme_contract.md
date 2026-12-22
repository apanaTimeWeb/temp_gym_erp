# Manager Support Tickets — Theme Contract

## Consumed Global Semantic Tokens
| Token | Usage |
| --- | --- |
| `--bg-page` | Page background & focus ring offset |
| `--bg-card` | Panels, modal, drawer, KPI cards |
| `--bg-surface` | Conversation thread stream surface |
| `--surface-highlight` | Sticky table header surface |
| `--surface-hover` | Row and control hover states |
| `--bg-input` | Form inputs, selects, search box |
| `--bg-overlay` | Drawer header/footer surfaces |
| `--overlay-backdrop` | Modal and drawer backdrop |
| `--border` / `--border-input` | Card dividers / AA form borders (`>=3:1`) |
| `--primary` / `--primary-hover` / `--primary-subtle` / `--primary-text` | Brand fills, subtle badges, AA gold text/icons |
| `--info` / `--info-bg` / `--info-text` | Solid accent bar, priority/status badges, admin labels |
| `--success-bg` / `--success-text` | Resolved status badges & KPI icons |
| `--warning-bg` / `--warning-text` | In-progress / high priority badges & KPI icons |
| `--danger` / `--danger-bg` / `--danger-text` | Error alerts, urgent badges |
| `--text-on-primary` | Foreground on solid primary buttons/bubbles |
| `--text-primary` / `--text-secondary` | Primary and secondary body text |
| `--focus-ring` | Keyboard `focus-visible` indicator |
| `--skeleton-base` | Loading skeleton fill |
| `--shadow-card` / `--shadow-dialog` / `--shadow-button` | Elevation layers |

## Layering & Motion
- Sticky table headers (`thead`, first `th`) and first column (`td`) use `z-10`.
- Modal and thread drawer overlays use `z-30`.
- Accent strips use solid `bg-primary` / `bg-info` (zero `bg-gradient-to-r`).
- All transitions/animations use `motion-safe:` (with `motion-reduce:hidden` on spinners).
