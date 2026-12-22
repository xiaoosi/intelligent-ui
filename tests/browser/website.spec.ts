import { test, expect } from '@playwright/test';
test.use({ baseURL: 'http://127.0.0.1:4194', reducedMotion: 'reduce' });
test('future signals, replay and theme switching preserve working controls', async ({
  page,
}) => {
  await page.goto('/');
  const payment = page.getByRole('slider', { name: 'Monthly investment' });
  await expect(page.locator('.amount')).toHaveText('$745,180');
  await payment.press('ArrowRight');
  await expect(page.locator('.control output').first()).toHaveText('$550');
  await expect(page.locator('.amount')).not.toHaveText('$745,180');
  await page.getByLabel('Toggle theme').click();
  await expect(page.locator('html')).toHaveClass('dark');
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('.control output').first()).toHaveText('$500');
  await expect(payment).toHaveAttribute('tabindex', '0');
  await page.getByRole('button', { name: 'Pause' }).click();
  await payment.press('ArrowRight');
  await expect(page.locator('.control output').first()).toHaveText('$550');
  await page.getByLabel('Playback speed').click();
  await page.getByRole('menuitem', { name: 'Instant' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.caption')).toHaveText('Projected balance');
  await expect(page.locator('.control output').first()).toHaveText('$550');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.cm-content')).toContainText(
    'payment',
  );
  await page.keyboard.press('Escape');
});
test('runs six working examples including host action and diagrams', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const sample = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();
  await sample('Sine wave');
  await expect(page.locator('.MafsView')).toBeVisible();
  await page.getByRole('slider', { name: 'Amplitude' }).press('ArrowRight');
  await expect(page.locator('.katex')).toContainText('1.6');
  await sample('Analytics');
  await expect(page.locator('.revenue .amount')).toHaveText('$782,000');
  await page.getByText('Europe', { exact: true }).click();
  await expect(page.locator('.revenue .amount')).toHaveText('$609,960');
  await sample('Architecture');
  const diagram = page.locator('.diagram img');
  await expect(diagram).toBeVisible();
  const url = await diagram.getAttribute('src');
  await page.getByText('Sequence diagram').click();
  await expect(diagram).not.toHaveAttribute('src', url!);
  await expect
    .poll(() => diagram.evaluate((e: HTMLImageElement) => e.naturalWidth))
    .toBeGreaterThan(0);
  await sample('Travel');
  await page.getByRole('switch').first().click();
  await expect(page.locator('.amount')).toHaveText('$710');
  await sample('Shopping');
  await sample('Get quote');
  await expect(page.locator('.summary b')).toContainText('$1,395');
  await sample('Investing');
  await expect(page.locator('.amount')).toHaveText('$745,180');
  expect(errors).toEqual([]);
});
test('runs edited source, reports parse errors, resets and supports small screens', async ({
  page,
}) => {
  await page.goto('/#playground/invest');
  await page.getByText('Prompt', { exact: true }).click();
  await expect(page.locator('.cm-content')).toContainText('Return only');
  await page.getByText('Source', { exact: true }).click();
  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('<p>Edited example</p>');
  await page.getByText('Run', { exact: true }).click();
  await expect(page.locator('.viewer')).toHaveText('Edited example');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('<p>Incomplete');
  await page.getByText('Run', { exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Incomplete UI source');
  await page.getByLabel('Reset source').click();
  await expect(page.locator('.amount')).toHaveText('$745,180');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#home');
  await expect(page.locator('.demoPanel')).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
