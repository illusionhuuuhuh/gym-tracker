# IronLog — Gym & Diet Tracker

[![CI & Deploy](https://github.com/illusionhuuuhuh/gym-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/illusionhuuuhuh/gym-tracker/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

A private, offline-first web app for tracking gym progress, diet and cardio, with ranks, daily tasks and friendly competition.

## Get the app

| Device | How |
|---|---|
| 📱 **Android** | Download `IronLog-x.y.z.apk` from the [latest release](https://github.com/illusionhuuuhuh/gym-tracker/releases/latest) and open it on your phone. |
| 💻 **Windows** | Download `IronLog-Setup-x.y.z.exe` from the [latest release](https://github.com/illusionhuuuhuh/gym-tracker/releases/latest) and run it. |
| 🍏 **iPhone / iPad** | Open the web app in Safari → Share → **Add to Home Screen**. |
| 🌐 **Any browser** | https://illusionhuuuhuh.github.io/gym-tracker/ (installable and works offline). |

> 🔒 **Private by design.** There is no backend. All data is stored on the user's own device. The website's Content-Security-Policy stops it from contacting any other site. The **Android app has no internet permission** and cloud backup is switched off. The **Windows app blocks all network access**. See [PRIVACY.md](PRIVACY.md).

## Features

| Area | What it does |
|---|---|
| ✨ **Design** | A frosted-glass look inspired by iOS, with light, dark and automatic themes, a floating tab bar and progress rings. Solid panels when Reduce transparency is on. |
| 🧠 **Smart Coach** | Suggests your next weight and reps for every lift, and a lighter week when you stall. |
| 💪 **Muscle balance** | Weekly sets per muscle group against a 10–20 set target, with a nudge on Home for skipped muscles. |
| 🗓️ **Training calendar** | 16-week activity heatmap showing workouts, cardio and PR days. |
| 🎯 **Plan** | Works out BMI and daily calories (Mifflin-St Jeor) from age, height and weight. You pick a goal (fat loss, lean bulk, recomposition, weight gain, maintain) and get calorie, macro and water targets plus a guide for that goal. |
| 🏋️ **Workouts** | Logs sets, reps and weight, with a workout timer and notes. Each lift is compared with last time (top set, estimated 1RM, volume) and PRs 🏆 are detected. Past workouts can be edited. |
| 🛠️ **Custom workouts** | A builder that allows a different weight and reps on each set. Includes 6 starter templates and a weekly schedule. |
| ⏱️ **Rest timer** | Starts automatically after a set, with an alert and vibration when rest is over. |
| 🧮 **Calculators** | Plate loading per side, and a 1RM calculator with a %-of-1RM table. |
| 🏃 **Cardio** | 13 activities. Calculates pace and calories burned, compares each session with the last one, and shows a weekly chart and personal bests. |
| 🥗 **Diet** | Tracks calories, macros and water. Quick-add foods (including Indian staples), save custom foods, and copy the previous day's food. |
| 📈 **Progress** | This week vs last week, strength charts, PRs, body weight and body measurements. |
| 🏅 **Ranks & achievements** | Earn XP to climb 19 ranks, from Rookie to Legend. 21 achievements to unlock. |
| ✅ **Daily tasks** | 5 new tasks every day. Most complete themselves from what you log. |
| 👤 **Accounts** | Several people on one device, each with a profile photo (camera or upload) and separate data. Passwords are salted and hashed. |
| ⚔️ **Compete** | Swap "battle card" links with friends to see weekly battles, head-to-head comparisons and a leaderboard. No server is involved. |

## Development

The app is plain HTML, CSS and JavaScript with **no build step**. Node.js 20 or newer is only needed for linting and tests.

```bash
npm install          # dev tools only (ESLint, Playwright)
npm start            # serve at http://127.0.0.1:4173
npm run lint         # ESLint
npm test             # Playwright end-to-end tests (desktop + mobile)
npm run check        # lint + tests
npm run build:web    # copy the app files into www/ (used by the apps and the website)
```

### Native apps
The Android and Windows apps wrap the same app files, so there is one codebase for every platform.

| | Tech | Folder | Build |
|---|---|---|---|
| Android | [Capacitor](https://capacitorjs.com) 8 | `android/` | `npm run android:sync`, then open `android/` in Android Studio (needs JDK 21 + Android SDK) |
| Windows | [Electron](https://www.electronjs.org) | `desktop/` | `cd desktop && npm install && npm run dist` → `desktop/dist/IronLog-Setup-x.y.z.exe` |

You don't need either toolchain on your own machine. **Pushing a version tag builds both apps on GitHub and publishes them as a Release:**
```bash
# 1. bump "version" in package.json and desktop/package.json, APP_VERSION in js/core.js, CACHE in sw.js; update CHANGELOG.md
git tag v1.1.0 && git push origin v1.1.0
```
The Android release is signed with a private key stored only in GitHub Actions secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`). If those secrets are missing, the workflow builds a test APK instead.

Locally, the tests use the installed Microsoft Edge. Use `PW_CHANNEL=chrome npm test` for Chrome, or run `npx playwright install chromium` first and then `PW_CHANNEL= npm test`.

### Project structure

```
index.html            App shell, Content-Security-Policy, script load order
css/styles.css        All styles
js/core.js            Storage, data model, schema migrations, shared helpers
js/gamification.js    Ranks, XP, daily tasks
js/workout-math.js    1RM, volume, comparisons, diet totals
js/plan.js            BMI / calorie / macro maths and goal guides
js/ui.js              Rendering, navigation, dialogs, accessibility, error recovery
js/home.js … js/settings.js   One file per screen
js/accounts.js        Accounts, login, profile photos and camera
js/compete.js         Battle cards, rivals, weekly battles, head-to-head
js/main.js            Boot
sw.js                 Service worker (offline support, website only)
android/              Android app (Capacitor), no internet permission, no cloud backup
desktop/              Windows/desktop app (Electron), network blocked, camera-only permission
scripts/build-web.mjs Copies the app files for the website and the apps
tests/                Playwright tests
scripts/serve.mjs     Zero-dependency dev server
```

The scripts are classic `<script>` files that share one global scope and load in the order listed in `index.html`. Views are HTML strings rendered with `render()`. **Any user-provided text must go through `esc()`.**

### Data & storage
- Each account's data is stored in `localStorage` under `ironlog-v1:<accountId>`, and the account list under `ironlog-accounts`.
- The data format is versioned (`SCHEMA_VERSION` in `js/core.js`). When the shape changes, bump the version and add a step to `migrate()`.
- Users can export and import a JSON backup from **Settings**.

## CI/CD
GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint and the full test suite on every push and pull request. A push to `main` is deployed to GitHub Pages **only if all checks pass**. Only the app files are published, not tests or tooling.
A version tag runs [`.github/workflows/release.yml`](.github/workflows/release.yml): tests → Android APK + Windows installer (with a desktop smoke test) → GitHub Release with SHA-256 checksums.

## Contributing, security, license
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md)
- [PRIVACY.md](PRIVACY.md)
- [CHANGELOG.md](CHANGELOG.md)
- License: [MIT](LICENSE)

*IronLog gives general fitness information, not medical advice.*
