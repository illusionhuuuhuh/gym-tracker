import { expect } from '@playwright/test';

// 1×1 PNG used as a profile picture in tests
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/** Accept every confirm()/prompt() the app shows (prompts get `promptText`). */
export function acceptDialogs(page, promptText = 'Test') {
  page.on('dialog', d => d.accept(d.type() === 'prompt' ? promptText : undefined));
}

/** Fill in and submit the "Create account" form on the current page. */
export async function createAccount(page, { name = 'Alex', user = 'alex', pass = 'pass1234', photo = true } = {}) {
  const seg = page.locator('.seg button', { hasText: 'Create account' });
  if (await seg.count()) await seg.click();
  if (photo) {
    await page.locator('label:has-text("Upload photo") input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('#sPhotoPrev img')).toBeVisible();
  }
  await page.locator('#sName').fill(name);
  await page.locator('#sUser').fill(user);
  await page.locator('#sPass').fill(pass);
  await page.locator('#sPass2').fill(pass);
  await page.locator('button.btn', { hasText: 'Create account' }).click();
}

/** Open the app fresh and sign up; turns off the auto rest timer so its bar never covers buttons. */
export async function signUp(page, opts = {}) {
  await page.goto('/');
  await createAccount(page, opts);
  await expect(page.locator('#userChip')).toContainText(opts.name || 'Alex');
  await page.evaluate(() => { S.restAuto = false; save(); });
}

/** Go to a screen with the tab bar. On phones, screens beyond the main four live under "More". */
export async function nav(page, label) {
  const tab = page.locator('#nav button', { hasText: label });
  if (await tab.isVisible()) return tab.click();
  await page.locator('#nav button.more').click();
  await page.locator('.sheet button', { hasText: label }).click();
}
export const closeModal = page => page.evaluate(() => closeModal());
