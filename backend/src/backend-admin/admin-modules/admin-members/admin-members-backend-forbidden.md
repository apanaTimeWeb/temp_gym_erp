# Domain: `admin-members` — Forbidden Patterns

- Zero controllers, services, repositories, or DTOs at `admin-members/` domain root (`admin-members.module.ts` is a pure aggregator).
- Zero sibling business module imports between `members-directory` and `members-blacklist-management`.
- Zero member write operations inside `members-directory`.
