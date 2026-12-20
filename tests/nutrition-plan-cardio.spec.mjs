import { test, expect } from '@playwright/test';
import { signUp, nav, closeModal } from './helpers.mjs';

test('plan calculates BMI, calories and sets diet goals', async ({ page }) => {
  await signUp(page);
  await page.getByLabel('Sex').selectOption('male');
  await page.getByLabel('Age (years)').fill('22');
  await page.getByLabel('Height (cm)').fill('175');
  await page.getByLabel('Weight (kg)').fill('70');
  await expect(page.locator('#planOut')).toContainText('22.9');
  await expect(page.locator('#planOut')).toContainText('2,618');
  await page.locator('.goal', { hasText: 'Fat loss' }).click();
  await expect(page.locator('#planOut')).toContainText('2,100');
  await page.locator('button', { hasText: 'Use these as my daily goals' }).click();
  expect(await page.evaluate(() => [S.profile.cal, S.profile.protein])).toEqual([2100, 155]);
});

test('diet logging totals food and escapes user text', async ({ page }) => {
  await signUp(page);
  await nav(page, 'Diet');
  await page.locator('.chip', { hasText: 'Egg (1 large)' }).click();
  await expect(page.locator('#main')).toContainText('78 kcal');

  const evil = '<img src=x onerror="window.__xss=1">';
  await page.locator('#fName').fill(evil);
  await page.locator('#fCal').fill('100');
  await page.locator('button', { hasText: /^Add$/ }).click();
  await expect(page.locator('#main')).toContainText(evil);            // shown as plain text…
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();     // …never executed
  expect(await page.evaluate(() => Math.round(dayTotals(today()).cal))).toBe(178);
});

test('cardio logs pace and compares with the previous session', async ({ page }) => {
  await signUp(page);
  await nav(page, 'Cardio');
  await page.locator('#cMin').fill('30');
  await page.locator('#cKm').fill('5');
  await expect(page.locator('#cEstTxt')).toContainText('6:00 /km');
  await page.locator('button', { hasText: '+ Log session' }).click();
  await expect(page.locator('.modal')).toContainText('First Running session');
  await closeModal(page);

  await page.locator('#cMin').fill('28');
  await page.locator('#cKm').fill('5');
  await page.locator('button', { hasText: '+ Log session' }).click();
  await expect(page.locator('.modal')).toContainText('24s/km faster');
});
