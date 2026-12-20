import { expect, test } from '@playwright/test';

const path = '/music/aquecimento-fry-scream/';

test('warm-up pauses on a timed video and finishes the scream block', async ({ page }) => {
  await page.clock.install();
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: '' }));
  await page.goto(path);
  const timer = page.getByRole('timer');
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await page.clock.fastForward(4000);
  await expect(page.locator('[data-phase]')).toHaveText('Faça o som');
  await page.locator('[data-video]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /q0CqM0S-MHc.*start=24$/);
  const paused = await timer.innerText();
  await page.clock.fastForward(5000);
  await expect(timer).toHaveText(paused);
  await page.keyboard.press('Escape');
  await expect(page.locator('.clip iframe')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fry scream', exact: true }).click();
  await expect(timer).toHaveText('4:20 / 5:00');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.clock.fastForward(41000);
  await expect(timer).toHaveText('5:00 / 5:00');
  await page.getByRole('button', { name: 'Recomeçar' }).click();
  await expect(timer).toHaveText('0:00 / 5:00');
});

test('the vocal guide is searchable and has eight videos in each language', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('aquecimento para fry scream');
  await page.getByRole('dialog').getByRole('link', { name: /Aquecimento para fry scream/ }).click();
  await expect(page).toHaveURL(new RegExp(path + '$'));
  await page.setViewportSize({width: 320, height: 720});
  for (const prefix of ['', '/en']) {
    await page.goto(prefix + path);
    await expect(page.getByRole('timer')).toBeVisible();
    const ids = await page.locator('.prose a[href*="youtube.com/watch"]').evaluateAll(links =>
      links.map(link => new URL((link as HTMLAnchorElement).href).searchParams.get('v')));
    expect(new Set(ids).size).toBe(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
