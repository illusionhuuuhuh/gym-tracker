# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [1.2.0] — 2026-12-23
### Added
- **New glass design**, inspired by iOS Liquid Glass. Frosted navigation, a floating tab bar, and readable frosted cards with large titles, progress rings, line icons and 44px touch targets.
- **Light and dark themes**, plus an Automatic option that follows the device. Change it in Settings, the More sheet or the header button.
- **Phone navigation:** a bottom tab bar with Home, Workout, Diet, Progress and **More**. Wider screens show every tab.
- **Smart Coach:** suggests next session's weight and reps for each lift, using double progression for 6–12 reps and load steps for heavy sets. After 3 sessions with no new best, it suggests a lighter week. **Use** fills in the plan.
- **Muscle balance:** weekly sets per muscle group against a 10–20 set target. Home warns about big muscles you skipped this week.
- **Training calendar:** 16-week activity heatmap with active days, best run and PR days.
- **Today rings** on Home for calories, protein, water and cardio.

### Changed
- Notifications and the rest timer float above the tab bar.
- The background glow is static and content cards use a lighter blur, so the design stays smooth on low-end phones.
- With "Reduce transparency" on, IronLog uses solid panels. With "Reduce motion" on, it uses no animation.

## [1.1.0] — 2026-12-21
### Added
- **Android app** (Capacitor). It has no internet permission, cloud backup and device transfer are switched off, it uses the camera only for the profile photo, and it has its own launcher icon and splash screen.
- **Windows app** (Electron) with an installer. It blocks all network access and only allows the camera.
- Release workflow: a version tag tests, builds and publishes both apps to GitHub Releases with SHA-256 checksums. The Android build is signed with a key kept in GitHub secrets.
- Desktop smoke test (launch, sign up, network blocked, data kept after restart).
- `scripts/build-web.mjs`: one build step shared by the website and both apps.

### Fixed
- Compete share links made inside an app now point to the public website, so friends can open them.

## [1.0.0] — 2026-12-20
First production release.

### Added
- **Accounts:** several users per device with a required profile photo (camera or upload), salted and hashed passwords, and separate data for each user.
- **Compete:** shareable battle-card links, rivals, weekly battles, head-to-head comparisons and an overall leaderboard.
- **Plan:** BMI, TDEE and goal-based calorie, macro and water targets, with guides for each goal.
- **Workouts:** sets, reps and weight logging, comparison with last time, PR detection, editing past workouts, a timer and notes.
- **Custom workouts:** per-set weight and reps, starter templates, weekly schedule, rest timer, and plate and 1RM calculators.
- **Cardio:** 13 activities with pace, calorie estimates, session comparison, a weekly chart and personal bests.
- **Diet:** macro and water tracking, quick-add and custom foods, copying the previous day.
- **Progress:** weekly report, strength and body-weight charts, body measurements.
- **Gamification:** 19 ranks, XP, daily tasks, streaks and 21 achievements.
- **App:** installable on phones and computers, works offline, backup export and import, persistent-storage request.

### Engineering
- Split the code into per-feature modules (`css/`, `js/`). There is still no build step.
- Content-Security-Policy blocks all connections to other sites.
- Crash recovery screen; global error handling.
- Versioned data format with migrations.
- Accessibility: labelled icon buttons, keyboard support for chips, Escape closes dialogs, focus styles, skip link, reduced-motion support.
- ESLint, a Playwright test suite (desktop and mobile), and GitHub Actions CI that deploys to Pages only when every check passes.
- Docs: README, PRIVACY, SECURITY, CONTRIBUTING, LICENSE.
