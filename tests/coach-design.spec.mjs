import { test, expect } from '@playwright/test';
import { signUp, nav } from './helpers.mjs';

test('Smart Coach suggests the next step (double progression, heavy sets, deload, bodyweight)', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    // history: one array per session (oldest first) of [weight, reps] sets
    const h = sessions => sessions.map((sets, i) => { const ex = { sets: sets.map(([weight, reps]) => ({ weight, reps })) }; return { d: '2026-01-0' + (i + 1), st: exStats(ex), ex }; });
    const t = (name, s) => { const x = coachTip(name, h(s)); return x && [x.kind, x.weight, x.reps]; };
    return {
      moreReps: t('Bench Press', [[[60, 8], [60, 8], [60, 7]]]),
      addWeight: t('Bench Press', [[[60, 12], [60, 12]]]),
      lowerBodyStep: t('Squat', [[[100, 12], [100, 12]]]),
      heavy: t('Squat', [[[140, 5], [140, 5]]]),
      deload: t('Bench Press', [[[80, 8]], [[80, 8]], [[80, 7]], [[80, 7]]]),
      bodyweight: t('Pull-up', [[[0, 9], [0, 8]]]),
      none: coachTip('Bench Press', [])
    };
  });
  expect(r).toEqual({
    moreReps: ['reps', 60, 8], addWeight: ['up', 62.5, 8], lowerBodyStep: ['up', 105, 8],
    heavy: ['up', 145, 5], deload: ['deload', 72.5, 7], bodyweight: ['reps', 0, 10], none: null
  });
});

test('the coach appears in the workout logger and fills in the plan', async ({ page }) => {
  await signUp(page);
  await page.evaluate(() => {
    S.workouts.push({ id: 'w1', date: dstr(new Date(Date.now() - 2 * 864e5)), ts: Date.now() - 2 * 864e5, exercises: [{ name: 'Bench Press', sets: [{ weight: 60, reps: 12 }, { weight: 60, reps: 12 }] }], prs: [] });
    save(); render();
  });
  await nav(page, 'Workout');
  await page.locator('button', { hasText: 'Repeat last workout' }).click();
  const coach = page.locator('.coach');
  await expect(coach).toContainText('62.5 kg × 8');
  await coach.locator('button', { hasText: 'Use' }).click();
  await expect(page.locator('.ex .set input').first()).toHaveValue('62.5');
  await expect(page.locator('.ex .set input').nth(1)).toHaveAttribute('placeholder', '8');
});

test('muscle balance counts weekly sets per muscle group, including custom exercises', async ({ page }) => {
  await signUp(page);
  const ms = await page.evaluate(() => {
    S.workouts.push({ id: 'w1', date: today(), ts: Date.now(), prs: [], exercises: [
      { name: 'Bench Press', sets: [{ weight: 60, reps: 8 }, { weight: 60, reps: 8 }, { weight: 60, reps: 0 }] }, // 2 done sets
      { name: 'Cable Lateral Raise', sets: [{ weight: 10, reps: 15 }] } // custom → guessed Shoulders
    ] });
    return muscleSets(7);
  });
  expect(ms.Chest).toBe(2);
  expect(ms.Triceps).toBe(1);     // helper muscle = ½ set each
  expect(ms.Shoulders).toBe(2);   // ½ + ½ from bench, 1 from the custom raise
  await nav(page, 'Progress');
  await expect(page.locator('#main')).toContainText('Muscle balance');
  await expect(page.locator('#main')).toContainText('Training calendar');
  await expect(page.locator('.heat i.tdy')).toHaveCount(1);
});

test('theme can be switched and is remembered on this device', async ({ page }) => {
  await signUp(page);
  await nav(page, 'Settings');
  await page.locator('.seg button', { hasText: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('#themeBtn').click(); // light → dark
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the tab bar is hidden on the sign-in screen and phones get a "More" sheet', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.locator('#nav')).toBeHidden();
  await signUp(page);
  await expect(page.locator('#nav')).toBeVisible();
  if (isMobile) {
    await expect(page.locator('#nav button.more')).toBeVisible();
    await expect(page.locator('#nav button', { hasText: 'Compete' })).toBeHidden();
    await nav(page, 'Compete');
    await expect(page.locator('#nav button.more')).toHaveClass(/on-sec/);
  } else {
    await expect(page.locator('#nav button.more')).toBeHidden();
    await expect(page.locator('#nav button', { hasText: 'Compete' })).toBeVisible();
  }
});
