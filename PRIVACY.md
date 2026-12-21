# Privacy Policy

_Last updated: 21 December 2026_

IronLog is built so that **your data never leaves your device**.

## What is stored, and where
Everything you enter stays in local storage on the device you're using: in your web browser for the website, or inside the app on Android and Windows. That includes your profile, workouts, diet, cardio, body measurements, profile photo and account details. IronLog has **no server, no database, no analytics, no ads and no trackers**.

- **Passwords:** stored only as a salted hash (SHA-256, 1,000 rounds), never as the password itself. They separate accounts that share a device. Anyone with full access to an unlocked device and technical knowledge could still read the browser's stored data, so don't reuse an important password.
- **Camera:** used only when you tap "Use camera" to take a profile photo. The image is cropped on your device and the camera is switched off right away. Nothing is recorded or uploaded.

## The Android and Windows apps
- **Android:** the app has **no internet permission**, so Android itself stops it from going online. Android's automatic cloud backup and device-to-device transfer are switched off for IronLog, so your data is never copied to Google's servers. The only permission it asks for is the camera, and only when you take a profile photo.
- **Windows:** the app blocks every network request and only ever allows the camera. Your data is kept in the app's folder on your computer (`%APPDATA%\IronLog`).
- Uninstalling the app deletes its data, so export a backup first if you want to keep it. To move to a new phone or computer, use **Settings → Export backup**, then **Import** on the new device.

## What leaves your device
Only what **you** choose to share:
- **Battle card links (Compete):** a link contains your display name, username, a small version of your profile photo, and summary stats (XP, workout counts, weekly totals, best lifts). It doesn't include your workouts, diet, measurements or password. The data is in the part of the link after `#`, which browsers don't send to the website's server. Whoever you send the link to can see that information.
- **Backups:** "Export backup" saves a file to your device. Where it goes next is up to you.

## Technical safeguards
The app has a Content-Security-Policy that blocks connections to any other website, so it can't send your data anywhere even by accident. The website host (GitHub Pages) only delivers the app's files and may keep standard server logs, such as IP addresses, under [GitHub's privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

## Deleting your data
- **One account:** Settings → Delete my account.
- **Everything:** clear this site's data in your browser settings.

Uninstalling the browser or clearing site data also deletes everything, so keep a backup if you need one.

## Children
IronLog is general fitness information, not medical advice. Users under 18 should check with a parent, doctor or qualified coach before changing their diet.
