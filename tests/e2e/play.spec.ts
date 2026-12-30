import { expect, test, type Page } from '@playwright/test';

const state = (page: Page) => page.evaluate(() => (window as any).__finfinity.snapshot());
const open = async (page: Page, query = 'seed=1', play = true) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The opening has its own test.
  await page.addInitScript(() => sessionStorage.setItem('finfinity.intro', 'yes'));
  await page.goto(`/?${query}`);
  await expect(page.locator('.stage[data-ready]')).toBeVisible();
  if (play) await page.getByRole('button', { name: 'Play', exact: true }).click();
  return errors;
};
/** Converts a point in the 800×600 world to page pixels. */
const at = async (page: Page, x: number, y: number) => {
  const box = (await page.locator('canvas').boundingBox())!;
  const zoom = Math.min(box.width / 800, box.height / 600);
  return { x: box.x + box.width / 2 + (x - 400) * zoom, y: box.y + box.height / 2 + (y - 300) * zoom };
};

test('C1 press, move and release casts once', async ({ page, isMobile }) => {
  const errors = await open(page);
  const start = await at(page, 100, 400);
  const end = await at(page, 700, 395);
  if (isMobile) {
    await page.touchscreen.tap(end.x, end.y);
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y);
    expect((await state(page)).casts).toBe(0);
    await page.mouse.up();
  }
  await expect.poll(async () => (await state(page)).casts).toBe(1);
  expect((await state(page)).aim).toBeCloseTo(Math.PI / 4, 1);
  expect(errors).toEqual([]);
});

test('C1 releasing above the water cancels', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse only');
  await open(page);
  const water = await at(page, 600, 400);
  const sky = await at(page, 600, 40);
  await page.mouse.move(water.x, water.y);
  await page.mouse.down();
  await page.mouse.move(sky.x, sky.y);
  await page.mouse.up();
  await page.waitForTimeout(200);
  expect((await state(page)).casts).toBe(0);
});

test('C2 keys aim, and holding Space casts once', async ({ page }) => {
  await open(page);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowLeft');
  expect((await state(page)).aim).toBeGreaterThan(Math.PI / 2 + 0.1);
  await page.keyboard.down('Space');
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(700);
    await page.keyboard.down('Space');
  }
  await page.keyboard.up('Space');
  expect((await state(page)).casts).toBe(1);
});

test('C3 pausing stops the clock and blocks casting', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  const before = (await state(page)).timeLeft;
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  expect((await state(page)).timeLeft).toBe(before);
  expect((await state(page)).casts).toBe(0);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await state(page)).timeLeft).toBeLessThan(before);
});

test('C3 a hidden tab pauses and stays paused', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
});

test('C5 the HUD shows score, quota and time', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('score')).toHaveText('0 of 400');
  await expect(page.getByTestId('time')).toHaveText(/^(60|59)$/);
});

test('C6 the end screen reports the round and restarts it', async ({ page }) => {
  await open(page, 'seed=1&duration=2');
  await page.keyboard.press('Space');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Out of time');
  await expect(dialog).toContainText('Casts1');
  await expect(dialog).toContainText(/Hit rate(0|100)%/);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect((await state(page)).casts).toBe(0);
});

test('K1 the lake fills the window', async ({ page }) => {
  await open(page);
  const box = (await page.locator('canvas').boundingBox())!;
  const view = page.viewportSize()!;
  expect([Math.round(box.width), Math.round(box.height)]).toEqual([view.width, view.height]);
});

test('the page does not scroll', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
});

const saved = (page: Page, run: object) =>
  page.addInitScript((value) => localStorage.setItem('finfinity.run', value), JSON.stringify(run));

test('P1 the shop takes the price from the carried score', async ({ page }) => {
  await saved(page, { level: 1, bank: 450, best: 450 });
  const errors = await open(page, 'seed=1', false);
  await expect(page.getByRole('dialog')).toContainText('Carp');
  await page.getByRole('button', { name: /Big hook/ }).click();
  await expect(page.getByTestId('score')).toHaveText('150 of 1100');
  await expect(page.getByRole('button', { name: /Twin spinner/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expect(await state(page)).toMatchObject({ level: 1, score: 150, powerUps: ['bighook'] });
  expect(errors).toEqual([]);
});

test('G3 a failed level gives the score and the purchases back', async ({ page }) => {
  await saved(page, { level: 2, bank: 1200, best: 1200 });
  await open(page, 'seed=1&duration=1', false);
  await page.getByRole('button', { name: /Twin spinner/ }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('score')).toHaveText('1200 of 1900');
});

test('G1 a cleared level leads to the next with the score kept, and New game starts over', async ({ page }) => {
  await saved(page, { level: 1, bank: 1300, best: 1300 });
  await open(page, 'seed=1&duration=1');
  await page.getByRole('button', { name: 'Next level' }).click();
  await expect(page.getByRole('dialog')).toContainText('Pearl');
  await expect(page.getByTestId('score')).toHaveText('1300 of 1900');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByTestId('score')).toHaveText('0 of 400');
});

test('W1 the opening plays once and can be skipped', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Skip the opening/ }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Skip the opening/ })).toHaveCount(0);
});

test('V9 the clock waits for Play', async ({ page }) => {
  const errors = await open(page, 'seed=1', false);
  await expect(page.getByRole('dialog')).toContainText('Finfinity');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  expect((await state(page)).timeLeft).toBe(60);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await state(page)).timeLeft).toBeLessThan(60);
  expect(errors).toEqual([]);
});

test('V7 the progress bar follows the quota', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('progressbar', { name: 'Quota progress' })).toHaveAttribute('value', '0');
});

test('V8 the mute choice is remembered', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Sound on' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible();
});

test('V11 only a portrait phone is told to turn sideways', async ({ page, isMobile }) => {
  await open(page);
  const hint = page.getByText('Turn your phone sideways');
  if (!isMobile) return expect(hint).toBeHidden();
  await expect(hint).toBeVisible();
  await page.setViewportSize({ width: 800, height: 390 });
  await expect(hint).toBeHidden();
});

test('a full round of aimed casts scores and ends without errors', async ({ page }) => {
  const errors = await open(page, 'seed=2&duration=12');
  for (let i = 0; i < 40 && (await state(page)).status === 'playing'; i++) {
    // Aim and cast inside the page: on a slow machine a driven click lands after the fish has gone.
    await page.evaluate(() => {
      const game = (window as any).__finfinity.snapshot();
      const fish = game.fish.find((f: any) => f.kind === 'small' && f.x > 120 && f.x < 680);
      if (game.line.phase !== 'ready' || !fish) return;
      // Where the minnow will be when the hook gets there.
      const seconds = Math.hypot(fish.x - 400, fish.y - 95) / 600;
      const canvas = document.querySelector('canvas')!;
      const box = canvas.getBoundingClientRect();
      const zoom = Math.min(box.width / 800, box.height / 600);
      const event = {
        bubbles: true,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        clientX: box.x + box.width / 2 + (fish.x + fish.vx * seconds - 400) * zoom,
        clientY: box.y + box.height / 2 + (fish.y - 300) * zoom,
      };
      for (const type of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, event));
    });
    await page.waitForTimeout(300);
  }
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 15_000 });
  expect((await state(page)).score).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
