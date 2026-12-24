# admin — Selenium UI Test Forbidden Patterns (`Rule 112`)

## FORBIDDEN-1: Brittle CSS/XPath Selector Fallbacks
Do not locate elements with class names, DOM positions, or fallback locators (`Rule 112` §9). Use `data-testid` exclusively; record missing IDs against the coverage ledger and frontend owner.

## FORBIDDEN-2: Fixed `time.sleep()` Waits
Do not call `time.sleep()` for synchronization (`Rule 112B`). Use explicit bounded `WebDriverWait` conditions.

## FORBIDDEN-3: Cross-Submodule Imports or Shared Runner State
Do not import helpers, page objects, or fixtures from sibling sub-modules (`Rule 112` §4). Execute each owning sub-module in a fresh pytest process with `--import-mode=prepend`.

## FORBIDDEN-4: Running Against Development or Production Databases
Do not mutate or read dev/prod databases (`Rule 43`, `Rule 112B`). Use isolated synthetic test identities and disposable tenant databases only.
