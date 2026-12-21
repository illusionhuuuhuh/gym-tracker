// Smoke test for the desktop app: launches the real Electron app and checks the essentials.
// Run from desktop/ after `npm run prepare-www`:  node smoke-test.mjs
// Uses Playwright from the repository root (npm install there first).
import { _electron as electron, expect } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { createAccount } from '../tests/helpers.mjs';

const userData = mkdtempSync(join(tmpdir(), 'ironlog-smoke-'));
const executablePath = createRequire(import.meta.url)('electron'); // the Electron installed in desktop/
const launch = () => electron.launch({ executablePath, args: ['.', `--user-data-dir=${userData}`], cwd: import.meta.dirname });
let app;
try {
  app = await launch();
  let win = await app.firstWindow();
  await expect(win).toHaveTitle(/IronLog/);
  await createAccount(win, { name: 'Desk', user: 'desk' });
  await expect(win.locator('#userChip')).toContainText('Desk');

  // Nothing can leave the computer: any outside request is blocked.
  const leaked = await win.evaluate(() => fetch('https://example.com/').then(() => true, () => false));
  if (leaked) throw new Error('outside network request was NOT blocked');

  // Data survives a restart (it is saved on this computer).
  await app.close();
  app = await launch();
  win = await app.firstWindow();
  const accounts = await win.evaluate(() => JSON.parse(localStorage.getItem('ironlog-accounts') || '[]').map(a => a.username));
  if (!accounts.includes('desk')) throw new Error('account was not kept after restart');
  console.log('Desktop smoke test passed: launches, signs up, blocks network, keeps data after restart.');
} finally {
  await app?.close().catch(() => {});
  rmSync(userData, { recursive: true, force: true });
}
