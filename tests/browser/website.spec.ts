import { test, expect } from '@playwright/test';
test.use({ baseURL: 'http://127.0.0.1:4194', reducedMotion: 'reduce' });
test('chart-first streaming, replay and theme switching preserve working controls', async ({
  page,
}) => {
  await page.goto('/');
  const payment = page.getByRole('slider', { name: 'Monthly investment' });
  await expect(page.locator('.amount')).toHaveText('$745,180');
  await expect(payment).toHaveAttribute('tabindex', '0');
  await payment.press('ArrowRight');
  await expect(page.locator('.control output').first()).toHaveText('$550');
  await expect(page.locator('.amount')).not.toHaveText('$745,180');
  await page.getByLabel('Toggle theme').click();
  await expect(page.locator('html')).toHaveClass('dark');
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('.answer strong')).toHaveText('30 years');
  await expect(page.locator('.portfolio .point')).toBeVisible();
  await expect(payment).toHaveCount(0);
  await expect(page.locator('.control output').first()).toHaveText('$500', {
    timeout: 10000,
  });
  await expect(payment).toHaveAttribute('tabindex', '0');
  await page.getByRole('button', { name: 'Pause' }).click();
  await payment.press('ArrowRight');
  await expect(page.locator('.control output').first()).toHaveText('$550');
  await expect(page.locator('.amount')).toHaveText('$819,698');
  await expect(page.getByRole('slider', { name: 'Time horizon' })).toHaveCount(
    0,
  );
  await page.getByLabel('Playback speed').click();
  await page.getByRole('menuitem', { name: 'Instant' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('button', { name: 'Replay' })).toBeVisible();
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
  const amplitude = page.getByRole('slider', { name: 'Amplitude' });
  await expect(amplitude).toHaveAttribute('tabindex', '0');
  await amplitude.press('ArrowRight');
  await expect(page.locator('.katex')).toContainText('1.6');
  await sample('Analytics');
  await expect(page.locator('.revenue .amount')).toHaveText('$782,000');
  await page.getByText('Europe', { exact: true }).click();
  await expect(page.locator('.revenue .amount')).toHaveText('$609,960');
  await sample('Architecture');
  const diagram = page.locator('.diagram img');
  await expect(diagram).toBeVisible();
  const url = await diagram.getAttribute('src');
  await page.getByRole('radio', { name: 'Sequence diagram' }).click();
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

test('Mermaid draws partial lines before controls arrive', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Architecture', exact: true }).click();
  const graph = page.locator('.diagram img');
  await expect(graph).toBeVisible();
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('.answer strong')).toHaveText('authorization');
  await expect(graph).toHaveAttribute('src', /Gateway/);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(graph).not.toHaveAttribute('src', /Receipt/);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(graph).toHaveAttribute('src', /Receipt/);
  await expect(page.getByRole('radio', { name: 'Payment flow' })).toBeVisible();
});
test('examples reserve the same space for the answer and controls', async ({
  page,
}) => {
  await page.goto('/');
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const height = () =>
      page
        .locator('.demoPanel')
        .evaluate((el) => el.getBoundingClientRect().height);
    await expect(page.locator('.controls')).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const baseline = await height();
    for (const name of [
      'Sine wave',
      'Analytics',
      'Architecture',
      'Travel',
      'Shopping',
      'Investing',
    ]) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(page.locator('.visual > :not(.loading)')).toBeVisible();
      await expect(page.locator('.controls p')).toBeVisible();
      expect(await height()).toBe(baseline);
    }
  }
});

test('map builds prop data and text but cannot return JSX', async ({
  page,
}) => {
  await page.goto('/#playground/invest');
  const run = async (text: string) => {
    await page.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText(text);
    await page.getByText('Run', { exact: true }).click();
  };
  await run(
    '<Revenue rows={[1,2,3].map(n => ({name:String(n), amount:n*100}))} /><p>{[1,2,3].map(n => n * 2).join(", ")}</p>',
  );
  await expect(page.locator('.revenue .amount')).toHaveText('$600');
  await expect(
    page.locator('.viewer p').filter({ hasText: '2, 4, 6' }),
  ).toHaveText('2, 4, 6');
  await run('<div>{[1,2,3].map(n => <span>{n}</span>)}</div>');
  await expect(page.getByRole('alert')).toBeVisible();
});

test('DSH examples use the plugin catalog and prompt', async ({ page }) => {
  await page.goto('/#playground/quiz');
  await page.getByRole('button', { name: 'goes' }).click();
  await expect(page.locator('.viewer')).toContainText('答对了');
  await page.locator('aside').getByText('HTML', { exact: true }).click();
  await expect(page.locator('aside')).toContainText('onClick');
  await page.getByRole('button', { name: 'Compound interest' }).click();
  await expect(page.locator('.iui-readout strong')).toContainText('100,626.57');
  await page.getByRole('button', { name: 'Prompt', exact: true }).click();
  await expect(page.locator('.sourcePane')).toContainText('self-contained');
  await expect(page.locator('aside')).not.toContainText('Portfolio');
});
