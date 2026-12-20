## What does this change?

## How was it tested?
- [ ] `npm run check` passes (lint + all tests)
- [ ] Tried it in a browser (desktop and/or phone)

## Checklist
- [ ] No data is sent off the device (no new network requests, CSP unchanged or tightened)
- [ ] User-entered text is escaped with `esc()` before it goes into HTML
- [ ] If the saved data shape changed: bumped `SCHEMA_VERSION` and added a step to `migrate()`
- [ ] If files were added/renamed: updated the `ASSETS` list in `sw.js` and bumped `CACHE`
- [ ] Added an entry to `CHANGELOG.md`
