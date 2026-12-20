# Security Policy

## Reporting a vulnerability
Please **don't open a public issue** for security problems. Report them privately through GitHub's [private vulnerability reporting](https://github.com/illusionhuuuhuh/gym-tracker/security/advisories/new). Include steps to reproduce and the impact you expect. You should get a reply within 7 days.

## Supported versions
Only the latest version deployed at https://illusionhuuuhuh.github.io/gym-tracker/ is supported.

## Security model
- **No backend.** All data lives in the user's browser storage. The app makes no network requests apart from loading its own files.
- **Content-Security-Policy** (in `index.html`): `connect-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`. Inline handlers require `script-src 'unsafe-inline'`, so **all user-controlled text must be escaped with `esc()`** before it's inserted into HTML. Tests check this.
- **Untrusted input:** battle-card links come from other people. They're decoded, checked field by field and normalised in `cleanCard()` (`js/compete.js`) before they're stored or displayed. Photos must be JPEG data URLs, IDs must be alphanumeric, and every number is coerced.
- **Passwords** are hashed with a per-account random salt (SHA-256, 1,000 rounds). This keeps people sharing a device apart. It doesn't protect against an attacker with full access to the device.
- **Known limits:** shared stats can't be verified, because they're produced on each user's own device. The leaderboard is for friendly competition only.
