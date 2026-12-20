import { test, expect } from '@playwright/test';
import { signUp, createAccount, PNG } from './helpers.mjs';

test('a profile picture is required to create an account', async ({ page }) => {
  await page.goto('/');
  await createAccount(page, { photo: false });
  await expect(page.locator('#aMsg')).toContainText('profile picture');
  await expect(page.locator('#nav')).toBeEmpty();

  await page.locator('label:has-text("Upload photo") input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('button.btn', { hasText: 'Create account' }).click();
  await expect(page.locator('#userChip img')).toBeVisible();
  await expect(page.locator('#nav button[aria-current="page"]')).toContainText('Plan'); // new users start on Plan
});

test('each account has separate data, and passwords are checked', async ({ page }) => {
  await signUp(page, { name: 'Alex', user: 'alex', pass: 'alexpass' });
  await page.evaluate(() => { addXP(250, 'test'); save(); });

  await page.locator('#userChip button').click();
  await page.locator('.modal button', { hasText: 'Log out' }).click();
  await expect(page.getByText("Who's training?")).toBeVisible();

  await createAccount(page, { name: 'Sam', user: 'sam', pass: 'sampass1' });
  await expect(page.locator('#userChip')).toContainText('Sam');
  expect(await page.evaluate(() => S.xp)).toBeLessThan(250);           // Sam doesn't get Alex's XP

  await page.evaluate(() => logout());
  await page.locator('.acc', { hasText: 'Alex' }).click();
  await page.locator('#aPass').fill('wrong');
  await page.locator('button.btn', { hasText: 'Sign in' }).click();
  await expect(page.locator('#aMsg')).toContainText('Wrong password');

  await page.locator('#aPass').fill('alexpass');
  await page.locator('button.btn', { hasText: 'Sign in' }).click();
  await expect(page.locator('#userChip')).toContainText('Alex');
  expect(await page.evaluate(() => S.xp)).toBeGreaterThanOrEqual(250);
});

test('usernames must be unique and valid', async ({ page }) => {
  await signUp(page, { user: 'alex' });
  await page.evaluate(() => logout());
  await createAccount(page, { name: 'Other', user: 'alex' });
  await expect(page.locator('#aMsg')).toContainText('already taken');
  await createAccount(page, { name: 'Other', user: 'a!' });
  await expect(page.locator('#aMsg')).toContainText('3–20 characters');
});

test('progress saved before accounts existed moves into the first account', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('ironlog-accounts')) localStorage.setItem('ironlog-v1', JSON.stringify({ xp: 480, workouts: [{ id: 'w', date: '2026-01-05', ts: 1, exercises: [{ name: 'Squat', sets: [{ reps: 5, weight: 100 }] }] }] }));
  });
  await page.goto('/');
  await expect(page.getByText('Move the progress already on this device')).toBeVisible();
  await createAccount(page);
  await expect(page.locator('#userChip')).toContainText('Alex');
  expect(await page.evaluate(() => [S.workouts.length, S.xp >= 480, localStorage.getItem('ironlog-v1')])).toEqual([1, true, null]);
});
