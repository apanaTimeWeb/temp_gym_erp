# Local quick access (development only)

The four buttons fill the existing email and password fields without submitting the form. Sign in still uses the existing authenticated backend. No default accounts or credentials are supplied.

To enable autofill, provision disposable accounts for each role on an isolated local test backend, then set the corresponding pairs in your untracked `.env.local` and restart the development server:

```dotenv
NEXT_PUBLIC_DEV_SUPERADMIN_EMAIL=
NEXT_PUBLIC_DEV_SUPERADMIN_PASSWORD=
NEXT_PUBLIC_DEV_ADMIN_EMAIL=
NEXT_PUBLIC_DEV_ADMIN_PASSWORD=
NEXT_PUBLIC_DEV_MANAGER_EMAIL=
NEXT_PUBLIC_DEV_MANAGER_PASSWORD=
NEXT_PUBLIC_DEV_TRAINER_EMAIL=
NEXT_PUBLIC_DEV_TRAINER_PASSWORD=
```

NEXT_PUBLIC variables are browser-visible, not secrets. Never put actual, production, shared, or externally accessible account credentials here. Do not expose the development server or deploy its build. The controls are excluded outside NODE_ENV=development. If a role has no configured pair, the UI shows a configuration error instead of filling fictional credentials.
