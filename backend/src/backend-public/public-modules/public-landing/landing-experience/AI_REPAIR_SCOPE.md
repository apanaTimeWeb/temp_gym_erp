# AI_REPAIR_SCOPE — landing-experience

- **Role:** `public`
- **Domain:** `public-landing`
- **Sub-Module:** `landing-experience`
- **Database Target:** NONE (UI-only mirror module)
- **Editable Boundary:** Strictly files inside `backend/src/backend-public/public-modules/public-landing/landing-experience/`.
- **Forbidden Touches:** Adding undocumented API endpoints or importing sibling sub-modules.
- **External Dependency Budget:** `0 / 7`.
- **Verification Command:** `npm test -- landing-experience --runInBand`
