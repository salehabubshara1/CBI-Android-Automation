# CBI Android Automation Test Plan

## Scope

This plan covers the Playwright JavaScript suite in `tests/mobile.spec.js`, running against a real Android device through Playwright `_android` and Chrome. The suite keeps the existing `pages/HomePage.js` Page Object Model and the target configuration in `config/sites.js`.

Do not replace real Android execution with emulation or desktop Chromium. Do not modify the existing 19 passing tests.

## Target environment

- Frontgate: `https://certwcs.frontgate.com/?aka_bypass=5C73514EE7A609054D81DE61DD9CA3D6`
- Ballard Designs: `https://certwcs.ballarddesigns.com/?aka_bypass=5C73514EE7A609054D81DE61DD9CA3D6`
- Garnet Hill: `https://certwcs.garnethill.com/?aka_bypass=5C73514EE7A609054D81DE61DD9CA3D6`
- Grandin Road: `https://certwcs.grandinroad.com/?aka_bypass=5C73514EE7A609054D81DE61DD9CA3D6`

## Existing 19-test coverage

| Count | Scenario | Current assertions |
|---:|---|---|
| 4 | Homepage, one per target site | Homepage loads; URL hostname matches; document title is non-empty; screenshot is captured |
| 4 | Product search, one per target site | Search term `pillow`; URL is `/ProductSearch2`; `searchTerm=pillow`; same hostname; body is visible; Frontgate heading is visible; screenshot is captured |
| 4 | Mobile navigation, one per target site | Mobile menu opens through the Page Object; target hostname remains unchanged; Frontgate also verifies `aria-expanded="true"` |
| 1 | Frontgate Bedroom category | Opens Furniture and Bedroom; hostname, `/indoor-furniture/bedroom-furnishings-storage/` pathname, and `index=1` are verified |
| 1 | Ballard category discovery | Opens the visible Furniture submenu; verifies the `/furniture/?index=1` link; lists visible category links; captures a screenshot |
| 1 | Ballard Furniture category | Selects Furniture View All; hostname, `/furniture/` pathname, and `index=1` are verified |
| 1 | Garnet Hill category discovery | Opens visible Bedding & Home content; verifies the `/bedding-home/bedding/?index=1` link; lists visible category links; captures a screenshot |
| 1 | Garnet Hill Bedding category | Selects the Bedding & Home tile; verifies `certwcs.garnethill.com`, `/bedding-home/bedding/`, and `index=1`; captures a final screenshot |
| 1 | Grandin Road category discovery | Opens visible Furniture content; verifies the `/indoor-furniture/?index=1` link; lists visible category links; captures a screenshot |
| 1 | Grandin Road Furniture category | Selects Furniture View All; hostname, `/indoor-furniture/` pathname, and `index=1` are verified |

**Validated total:** 19 tests.

## Environment and isolation checks

1. Before the suite, Playwright `_android.devices()` must expose a real connected Android device.
2. The suite selects the first connected device and must log its model and serial.
3. Chrome is force-stopped before the browser context is launched.
4. Each test creates and closes a separate page through `runOnAndroid()`.
5. Suite cleanup closes the browser context and Android device connection.
6. If no device is connected, the suite must fail with `No real Android device connected. Check ADB.` rather than falling back to an emulator or desktop browser.
7. Failed tests capture a site-specific `*-test-error.png`; successful category and search flows capture their existing screenshots.

## Existing scenario details

### 1. Homepages

Open each configured certification URL independently. Verify the loaded hostname, a non-empty document title, and capture a site screenshot.

### 2. Product search

Open each site and submit `pillow` through the existing `searchForProduct()` Page Object method. Verify the same target hostname, `/ProductSearch2`, `searchTerm=pillow`, visible body content, and where implemented, the Frontgate search-results heading.

### 3. Mobile navigation

Open each site and invoke `openMobileMenu()`. The menu must leave the page on the target hostname. For Frontgate, confirm `#shop-nav-button` reports `aria-expanded="true"`.

### 4. Category navigation and discovery

- Frontgate: Furniture, then Bedroom, to `/indoor-furniture/bedroom-furnishings-storage/`.
- Ballard Designs: discover and navigate to `/furniture/` through the visible View All link.
- Garnet Hill: discover Bedding & Home and navigate to `/bedding-home/bedding/` through the primary tile/arrow behavior.
- Grandin Road: discover and navigate to `/indoor-furniture/` through the visible View All link.

For category assertions, verify hostname, normalized pathname, and `index=1` together. Do not accept a stale page URL or navigation to another target site.

## Missing scenarios

These scenarios are gaps in the current 19-test suite and should be added only through a future test-plan-approved change. They must not be inferred as passing coverage.

### Negative and resilience

1. **No Android device:** validate the explicit setup failure and suite short-circuit.
2. **ADB/device disconnection:** verify no later test proceeds and cleanup remains safe.
3. **Homepage wrong domain:** verify hostname mismatch fails and an error screenshot is captured.
4. **Search empty, whitespace-only, no-result, and special-character terms:** define expected validation/no-results behavior first.
5. **Search while a previous page or cookie state exists:** verify that the first test data does not leak into another site.
6. **Slow or failed header hydration:** verify visible menu controls are not clicked before header readiness.
7. **Menu unavailable or modal timeout:** verify a clear timeout and page cleanup.
8. **Menu close/reopen:** verify dismissal and reopening without duplicate visible dialogs.
9. **Wrong category hostname, path, or `index`:** verify each category check independently rejects bad combinations.
10. **Browser navigation failure/page error:** verify page errors and failed category responses are not silently passed.

### Additional functional coverage

1. **Search results on all sites:** verify a visible results container or a no-results state, not only URL and body visibility.
2. **Back navigation:** verify Android Chrome back behavior restores a usable homepage or category state.
3. **Orientation/viewport change:** verify navigation and search remain usable on the real device after a viewport change.
4. **Network interruption and retry:** verify no stale category URL is accepted after a failed reload.
5. **Category siblings:** add assertions for the intended subcategories behind the inspected top-level entries, rather than discovery-only logging.
6. **Persistence:** run a representative smoke test repeatedly to establish that the suite remains repeatable and isolated.

## Execution rules

- Run only the Playwright mobile suite using the project's existing real-Android configuration.
- Use `HomePage` methods for homepage, search, menu, and category interaction behavior.
- Keep target URLs in `config/sites.js`.
- Capture normal and error screenshots in `screenshots/`.
- A discovery test may log visible category links, but it must not be combined with navigation unless the plan explicitly defines both outcomes.
- A scenario is considered covered only when an automated assertion exists; console logs alone do not count as validation.
