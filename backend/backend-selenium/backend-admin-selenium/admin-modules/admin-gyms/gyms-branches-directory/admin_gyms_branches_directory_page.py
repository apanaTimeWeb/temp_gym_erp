# RESPONSIBILITY: Isolates Selenium WebDriver configuration and data-testid waits for gyms-branches-directory (Rules 112, 112B).
# FLOW: test-admin-gyms-branches-directory-selenium.py -> local helper -> strict data-testid locator wait.

import os

from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

DEFAULT_WAIT_SECONDS = 15


def get_frontend_base_url() -> str:
    """Returns frontend origin from environment (defaults to local Next.js port 3000)."""
    return os.environ.get("SELENIUM_FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")


def wait_for_testid(driver: WebDriver, test_id: str, timeout: int = DEFAULT_WAIT_SECONDS) -> WebElement:
    """Waits explicitly for an element located strictly by stable data-testid (no CSS/XPath fallbacks)."""
    locator = (By.CSS_SELECTOR, f"[data-testid='{test_id}']")
    return WebDriverWait(driver, timeout).until(EC.visibility_of_element_located(locator))
