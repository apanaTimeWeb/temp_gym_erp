# Selenium Test Contract — `admin-gyms/gyms-branches-directory`

- **Route**: `/frontend_admin/admin_gyms/gyms_branches_directory`
- **Owner**: `admin/admin-gyms/gyms-branches-directory`
- **Required Mode**: `REAL_INTEGRATED` for server-backed branch search/detail flows; `UI_BEHAVIOR` for navigation links.
- **Locator Standard**: Strict `data-testid` only (`Rule 112` §9). Missing IDs logged under `FCR-004`.
- **Execution Command**:
  ```bash
  python -m pytest -c "backend/backend-selenium/pytest.ini" "backend/backend-selenium/backend-admin-selenium/admin-modules/admin-gyms/gyms-branches-directory" --junitxml="selenium-test-report/gyms-branches-directory/junit-results.xml"
  ```
- **Prerequisites**: Running Next.js frontend + NestJS backend + disposable `TENANT_DB` + ChromeDriver + `SELENIUM_RUN_ENABLED=true`.
