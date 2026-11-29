# CBI Android Additional Scenarios Not Executed

The following scenarios from `specs/android-automation-test-plan.md` were not executed because the current Playwright real-Android setup does not provide or define the required behavior safely.

- **No Android device:** requires intentionally removing ADB/device state and re-running setup; the current setup must instead continue to fail exactly as implemented.
- **ADB/device disconnection:** requires deliberately disconnecting or stopping a real device during execution; no safe automated trigger exists in the existing Page Object.
- **Homepage wrong domain:** requires a controllable wrong-domain fixture or an intercepted navigation response; none is configured.
- **Empty, whitespace-only, no-result, and special-character searches:** the plan requires expected validation/no-results behavior to be defined first.
- **Search state isolation:** cookie/state isolation and a no-leak assertion need a configured test isolation contract.
- **Slow or failed header hydration:** would require deterministic network/header fault injection not configured in the current setup.
- **Menu unavailable/modal timeout:** relies on fault injection and a documented timeout contract absent from the current setup.
- **Wrong category hostname/path/index:** this is negative fault coverage requiring controllable mismatched URLs; existing category methods use fixed POM destinations.
- **Browser navigation failure/page error:** requires controlled response/page-error fault injection and a pass/fail contract absent from the setup.
- **Orientation/viewport change:** Playwright Android `device.launchBrowser()` does not expose the required stable real-device orientation control contract in the existing suite.
- **Network interruption and retry:** requires a real-device network fault and retry contract not configured by the plan or Page Object.
- **Category siblings:** intended subcategory destinations and stable selectors are not defined by the test plan for all top-level entries.
- **Persistence repeated smoke:** repeat-count and pass criteria are not defined beyond the existing suite isolation contract.
