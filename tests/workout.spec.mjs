import { test, expect } from '@playwright/test';
import { signUp, nav, closeModal, acceptDialogs } from './helpers.mjs';

async function logBench(page, kg, reps) {
  await nav(page, 'Workout');
  await page.locator('button', { hasText: 'Start new workout' }).click();
  await page.locator('#newEx').fill('Bench Press');
  await page.locator('#newEx').press('Enter');
  const set = page.locator('.ex .set').first();
  await set.locator('input').nth(0).fill(String(kg));
  await set.locator('input').nth(1).fill(String(reps));
  await page.locator('button', { hasText: 'Finish workout' }).click();
  await expect(page.locator('.modal')).toBeVisible();
}

test('compares each workout with last time and detects PRs', async ({ page }) => {
  await signUp(page);
  await logBench(page, 60, 8);
  await expect(page.locator('.modal')).toContainText('Workout complete');
  await expect(page.locator('.modal')).toContainText('First time');
  await closeModal(page);

  await logBench(page, 65, 8);
  await expect(page.locator('.modal')).toContainText('NEW PR');
  await expect(page.locator('.modal')).toContainText('stronger than last time');
  await expect(page.locator('.modal')).toContainText('+5kg');
  await closeModal(page);

  const xp = await page.evaluate(() => S.xp);
  expect(xp).toBeGreaterThanOrEqual(30 + 30 + 20); // 2 workouts + 1 PR
});

test('custom workout builder supports a different weight on every set', async ({ page }) => {
  acceptDialogs(page);
  await signUp(page);
  await nav(page, 'Workout');
  await page.locator('button', { hasText: '+ Create workout' }).click();
  await page.locator('#tplName').fill('Pyramid Push');
  await page.getByRole('button', { name: '+ Bench Press', exact: true }).click();
  const sets = page.locator('.ex .set');
  await expect(sets).toHaveCount(3);
  for (const [i, kg] of [40, 60, 80].entries()) await sets.nth(i).locator('input').first().fill(String(kg));
  await page.locator('button', { hasText: '💾 Save workout' }).click();
  await expect(page.locator('#main')).toContainText('Pyramid Push');
  await expect(page.locator('#main')).toContainText('3 sets · 40 → 80 kg');

  // starting it pre-fills each set's own weight
  await page.locator('.list-item', { hasText: 'Pyramid Push' }).locator('button', { hasText: 'Start' }).click();
  expect(await page.evaluate(() => S.draft.exercises[0].sets.map(s => s.weight))).toEqual([40, 60, 80]);
});

test('editing a past workout recalculates later comparisons', async ({ page }) => {
  await signUp(page);
  await logBench(page, 60, 8); await closeModal(page);
  await logBench(page, 65, 8); await closeModal(page);
  const firstId = await page.evaluate(() => sortedWorkouts()[1].id);
  await page.evaluate(id => editWorkout(id), firstId);
  await page.locator('.ex .set input').first().fill('70');
  await page.locator('button', { hasText: 'Save changes' }).click();
  const later = await page.evaluate(() => sortedWorkouts()[0]);
  expect(later.prs).toEqual([]);          // 65 kg is no longer a PR once the earlier session is 70 kg
  expect(later.improve).toBeLessThan(0);
});

test('plate and 1RM calculators', async ({ page }) => {
  await signUp(page);
  await nav(page, 'Workout');
  await page.locator('button', { hasText: 'Plate & 1RM calculator' }).click();
  await page.locator('#plT').fill('102.5');
  await expect(page.locator('#plOut')).toHaveText(/25\s*15\s*1\.25/);
  await page.locator('#rmW').fill('100');
  await page.locator('#rmR').fill('5');
  await expect(page.locator('#rmOut')).toContainText('116.7 kg');
});
