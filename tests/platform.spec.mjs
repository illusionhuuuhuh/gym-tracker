import { test, expect } from '@playwright/test';
import { signUp, nav } from './helpers.mjs';

test.describe('privacy & security', () => {
  test('the app never contacts another website', async ({ page, baseURL }) => {
    const foreign = [];
    page.on('request', r => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) foreign.push(r.url()); });
    await signUp(page);
    for (const t of ['Home', 'Plan', 'Workout', 'Cardio', 'Diet', 'Progress', 'Rank', 'Compete', 'Settings']) await nav(page, t);
    expect(foreign).toEqual([]);
  });

  test('Content-Security-Policy blocks sending data to other sites', async ({ page }) => {
    await page.goto('/');
    const blocked = await page.evaluate(() => fetch('https://example.com/collect', { method: 'POST', body: 'x' }).then(() => false, () => true));
    expect(blocked).toBe(true);
  });

  test('passwords are never stored in plain text', async ({ page }) => {
    await signUp(page, { pass: 'SuperSecret99' });
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).not.toContain('SuperSecret99');
  });
});

test.describe('reliability', () => {
  test('a crashing screen shows a recovery panel and keeps data', async ({ page }) => {
    await signUp(page);
    await page.evaluate(() => { addXP(77, 'test'); save(); window.viewHome = () => { throw new Error('boom'); }; go('home'); });
    await expect(page.locator('#main')).toContainText("This screen couldn't load");
    await expect(page.locator('#main')).toContainText('Your data is safe');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem(KEY)).xp)).toBeGreaterThanOrEqual(77);
  });

  test('old saved data is migrated to the current format', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate(() => { const d = merge({ xp: 5, workouts: {}, cardio: 'oops' }); return [d.schema, Array.isArray(d.workouts), Array.isArray(d.cardio), d.xp]; });
    expect(r).toEqual([2, true, true, 5]);
  });

  test('works offline after the first visit', async ({ page, context }) => {
    await signUp(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // let the service worker take control and cache files
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#userChip')).toContainText('Alex');
    await context.setOffline(false);
  });

  test('install manifest is valid', async ({ request }) => {
    const m = await (await request.get('/manifest.webmanifest')).json();
    expect(m.short_name).toBe('IronLog');
    expect(m.icons.map(i => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    for (const i of m.icons) expect((await request.get('/' + i.src)).ok()).toBe(true);
  });
});

test.describe('accessibility', () => {
  test('every button has an accessible name on every screen', async ({ page }) => {
    await signUp(page);
    for (const t of ['Home', 'Plan', 'Workout', 'Cardio', 'Diet', 'Progress', 'Rank', 'Compete', 'Settings']) {
      await nav(page, t);
      const unnamed = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => !(b.getAttribute('aria-label') || b.textContent.trim())).map(b => b.outerHTML));
      expect(unnamed, `screen: ${t}`).toEqual([]);
    }
  });

  test('dialogs close with Escape and clickable chips work from the keyboard', async ({ page }) => {
    await signUp(page);
    await page.locator('#userChip button').click();
    await expect(page.locator('[role=dialog]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[role=dialog]')).toHaveCount(0);

    await nav(page, 'Diet');
    const chip = page.locator('.chip', { hasText: 'Banana' });
    await expect(chip).toHaveAttribute('role', 'button');
    await chip.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toContainText('105 kcal');
  });
});

test('core calculations', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => ({
    rookie: rankInfo(0).name, bronze: rankInfo(100).name, legend: rankInfo(1e6).name,
    e1rm: Math.round(e1rm(100, 5) * 10) / 10,
    week: weekRange(0).length, monday: new Date(weekRange(0)[0] + 'T00:00').getDay(),
    summary: setSummary({ sets: [{ weight: 60, reps: 8 }, { weight: 60, reps: 8 }] })
  }));
  expect(r).toEqual({ rookie: 'Rookie', bronze: 'Bronze I', legend: 'Legend', e1rm: 116.7, week: 7, monday: 1, summary: '2 × 8 @ 60 kg' });
});
