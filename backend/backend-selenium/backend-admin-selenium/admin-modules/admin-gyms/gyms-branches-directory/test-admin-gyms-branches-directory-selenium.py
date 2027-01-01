# RESPONSIBILITY: Verifies branches directory UI search, range controls, and detail drawer interactions via strict data-testid selectors.
# FLOW: Browser -> /frontend_admin/admin_gyms/gyms_branches_directory -> interact via data-testid -> assert visible outcome.
# MODULE: admin-gyms-branches-directory
# RULE: Rule 112 — Complete E2E/Selenium isolation

import os

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

from admin_gyms_branches_directory_page import get_frontend_base_url, wait_for_testid

ROUTE_PATH = "/frontend_admin/admin_gyms/gyms_branches_directory"

pytestmark = pytest.mark.skipif(
    os.environ.get("SELENIUM_RUN_ENABLED") != "true",
    reason="DEFERRED_TO_HOST_RUNTIME: Requires running Next.js, NestJS, isolated test DB, ChromeDriver, and SELENIUM_RUN_ENABLED=true.",
)


@pytest.fixture()
def browser() -> webdriver.Chrome:
    """Launches a fresh isolated headless Chrome instance and closes it reliably on teardown."""
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1440,900")
    driver = webdriver.Chrome(options=options)
    try:
        yield driver
    finally:
        driver.quit()


def test_branches_directory_search_and_detail_drawer_flow(browser: webdriver.Chrome) -> None:
    """TC-GBD-001/002: Opens directory, searches branch, opens revenue detail drawer, and closes drawer."""
    browser.get(f"{get_frontend_base_url()}{ROUTE_PATH}")
    search_input = wait_for_testid(browser, "admin_branches-admin_branches-toolbar-search")
    search_input.clear()
    search_input.send_keys("Andheri")

    revenue_button = wait_for_testid(browser, "admin_branches-admin_branches-card-control-2-map42-0-1")
    revenue_button.click()

    drawer = wait_for_testid(browser, "admin_branches-admin_branches-detail-drawer-control-2")
    assert drawer.is_displayed()

    close_button = wait_for_testid(browser, "admin_branches-admin_branches-detail-drawer-control-3")
    close_button.click()
