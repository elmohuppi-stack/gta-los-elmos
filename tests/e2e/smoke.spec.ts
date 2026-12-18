import { test, expect } from '@playwright/test';

test('Spiel startet, zeigt die HUD und reagiert auf Gas ohne Konsolenfehler', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto('./');
  await page.getByRole('button', { name: 'Klicken zum Starten' }).click();
  await expect(page.locator('#hud')).toBeVisible();

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2000);
  await page.keyboard.up('KeyW');

  const hud = await page.locator('#hud').innerText();
  const kmh = parseFloat(hud);
  expect(kmh).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});
