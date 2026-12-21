import { test, expect } from '@playwright/test';
import { signUp, createAccount } from './helpers.mjs';

test('two friends on different phones can become rivals via a shared link', async ({ browser }) => {
  // Phone A
  const a = await (await browser.newContext()).newPage();
  await signUp(a, { name: 'Alex', user: 'alex' });
  await a.evaluate(() => { addXP(500, 'test'); save(); });
  const link = await a.evaluate(() => makeShareLink());
  expect(link).toContain('#rival=');

  // Phone B opens the link before having an account
  const b = await (await browser.newContext()).newPage();
  await b.goto(link);
  await createAccount(b, { name: 'Sam', user: 'sam' });
  await expect(b.locator('.modal')).toContainText('wants to compete');
  await b.locator('.modal button', { hasText: 'Add as rival' }).click();

  await expect(b.locator('#nav button[aria-current="page"]')).toContainText('Compete');
  await expect(b.locator('#main')).toContainText('Head-to-head');
  await expect(b.locator('#main')).toContainText(/Alex leads/);
  expect(await b.evaluate(() => S.rivals.map(r => r.n))).toEqual(['Alex']);
  expect(b.url()).not.toContain('#rival='); // link fragment is cleaned from the address bar
});

test('battle cards from links are validated and sanitized', async ({ page }) => {
  await signUp(page);
  const res = await page.evaluate(() => {
    const enc = o => '#rival=' + b64e(JSON.stringify(o));
    return {
      badId: parseCard(enc({ v: 1, id: "x');alert(1)//", n: 'X', s: {} })),
      cleaned: parseCard(enc({ v: 1, id: 'abcd1234', n: '<b>hi</b>', u: '<u>', p: 'x" onerror="alert(1)', s: { xp: '<script>', tw: 5 } })),
      garbage: parseCard('hello')
    };
  });
  expect(res.badId).toBeNull();
  expect(res.garbage).toBeNull();
  expect(res.cleaned).toMatchObject({ id: 'abcd1234', u: 'u', p: null, s: { xp: 0, tw: 5 } });
});

test('share links made inside the Android/Windows app point to the public website', async ({ page }) => {
  await page.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  await signUp(page);
  expect(await page.evaluate(() => IS_NATIVE_APP)).toBe(true);
  const link = await page.evaluate(() => makeShareLink());
  expect(link.startsWith('https://illusionhuuuhuh.github.io/gym-tracker/#rival=')).toBe(true);
  // the offline cache is a website feature; the apps already have their files built in
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.length))).toBe(0);
});
