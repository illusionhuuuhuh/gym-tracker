# Contributing

Thanks for helping improve IronLog!

## Setup
```bash
git clone https://github.com/illusionhuuuhuh/gym-tracker.git
cd gym-tracker
npm install
npm start          # http://127.0.0.1:4173
```

## Before opening a pull request
1. `npm run check` must pass (ESLint and every Playwright test on desktop and mobile).
2. Add or update tests for any behaviour you change (`tests/*.spec.mjs`).
3. Add an entry under **Unreleased** in `CHANGELOG.md`.

## Rules of the codebase
- **Privacy first:** never add analytics, trackers, external scripts, fonts or network calls. The CSP blocks them anyway.
- **Escape user text:** anything a user (or a shared link) can control must go through `esc()` before it's put into HTML.
- **Don't break saved data:** if you change the shape of stored data, bump `SCHEMA_VERSION` in `js/core.js` and add a step to `migrate()`.
- **New or renamed files:** add them to `index.html` (in load order) and to `ASSETS` in `sw.js`, then bump `CACHE`.
- **Keep it build-free:** plain HTML, CSS and JavaScript that runs directly in the browser.
- **Style:** 2-space indent, single quotes, semicolons. See `.editorconfig` and `eslint.config.mjs`.

## Commit messages
Use a short imperative summary line, e.g. `Add rest-timer vibration toggle`, with details in the body if needed.
