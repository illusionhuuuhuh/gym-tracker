# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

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
