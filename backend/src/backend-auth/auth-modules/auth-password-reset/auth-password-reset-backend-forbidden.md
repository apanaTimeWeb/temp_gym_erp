# Domain Forbidden Rules — `auth-password-reset`

1. Never place business controllers, services, DTOs, or repositories in the domain root (Rule 0A.2).
2. Never import sibling auth domains (`auth-login`, `auth-session`, `auth-logout`) directly (Rule 0A.2).
3. Never persist OTPs or reset grants in process RAM (`Map`/`Set`) (Rules 03, 27).
4. Never leak account existence via differing `message` or `transport` fields.
5. Never execute SMTP network calls inside a PostgreSQL transaction (Rule 22).
