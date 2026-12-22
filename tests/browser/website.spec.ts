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

test('homepage explains the bridge, comparison and three-step API', async ({
  page,
}) => {
  await page.goto('/');
  const meta = page.locator('.demoMeta');
  await expect(meta.getByLabel('Bridged React stack')).toContainText(
    'Radix Slider',
  );
  await page.getByRole('button', { name: 'Sine wave', exact: true }).click();
  await expect(meta).toContainText('Mafs');
  await expect(meta).toContainText('KaTeX');
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(meta.locator('.hint')).toContainText('your edit survives');
  await expect(meta.locator('.hint')).toContainText('Live', { timeout: 10000 });

  await page.getByRole('navigation').getByText('How it works').click();
  await expect(page).toHaveURL(/#how$/);
  await expect(page.locator('#how')).toBeInViewport();
  await expect(page.locator('#how .cell')).toHaveCount(5);
  for (const text of [
    'Radix UI',
    'Mermaid',
    'signal(500)',
    'computed()',
    'defineAction',
    '16 MiB',
    '50 ms',
  ])
    await expect(page.locator('#how')).toContainText(text);

  const matrix = page.getByRole('table', { name: 'Approach comparison' });
  await expect(matrix.getByRole('row')).toHaveCount(6);
  await expect(matrix.getByRole('columnheader')).toContainText([
    '',
    'HTML / iframe artifacts',
    'Static JSON UI',
    'Intelligent UI',
  ]);
  await expect(
    matrix.getByRole('row', { name: /Interactive mid-stream/ }),
  ).toContainText('Before <script> arrives');

  const steps = page.locator('#start .step');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toContainText('defineComponent');
  await expect(steps.nth(1)).toContainText(
    'generatePrompt(components, actions)',
  );
  await expect(steps.nth(2)).toContainText(
    '<StreamRenderer content={text} streaming={!done}',
  );
  await expect(page.locator('#start')).not.toContainText('createScope');
  await expect(page.locator('#start')).not.toContainText('blockId=');
  await expect(
    page.getByRole('button', { name: 'Copy step 3 code' }),
  ).toBeVisible();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator('#start').scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test('playground shows stream position, runtime phase and host action log', async ({
  page,
}) => {
  await page.goto('/#playground/shop');
  const status = page.locator('.inspector [role="status"]');
  await expect(status).toContainText('Interactive');
  await expect(status).toContainText('Active Worker · Isolated VM');
  await expect(page.getByLabel('Bridged React stack')).toContainText(
    'Host Action · Zod',
  );
  const log = page.getByRole('log', { name: 'Host action log' });
  await expect(log).toContainText('Get quote');
  await page.getByRole('button', { name: 'Get quote' }).click();
  await expect(log).toContainText('actions.price({ model: 1, memory: 16 })');
  await expect(log).toContainText(/Zod OK → \d+ms → "\$1,395 · In stock"/);
  await expect(page.locator('.summary b')).toContainText('$1,395');

  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('.sourcePane .cm-streamCursor')).toBeVisible();
  await expect(page.locator('.sourcePane .cm-pending').first()).toBeVisible();
  await expect(page.locator('.scriptBadge')).toHaveText('No <script> yet');
  await expect(status).toContainText('Markup streaming');
  await expect(page.getByRole('button', { name: 'Get quote' })).toBeVisible({
    timeout: 10000,
  });
  await expect(page.locator('.scriptBadge')).toHaveText('<script> arrived', {
    timeout: 10000,
  });
  await expect(status).toContainText('Script executing');
  await expect(status).toContainText('Interactive', { timeout: 10000 });
  await expect(page.locator('.sourcePane .cm-streamCursor')).toHaveCount(0);

  await page.getByRole('button', { name: 'Investing', exact: true }).click();
  const inspector = page.getByRole('button', { name: 'Inspector' });
  await expect(inspector).toHaveAttribute('aria-expanded', 'true');
  await inspector.click();
  await expect(page.locator('#inspector-body')).toHaveCount(0);
  await inspector.click();
  await expect(page.getByLabel('Bridged React stack')).toContainText(
    'Radix Slider',
  );
});

test('sandbox test rejects bad actions and survives an infinite loop', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#playground/sandbox');
  const probe = page.locator('.probeStatus');
  await page.getByRole('button', { name: 'Update a signal' }).click();
  await expect(page.locator('.probe strong')).toHaveText('1');
  await page.getByRole('button', { name: 'Call unregistered action' }).click();
  await expect(probe).toHaveText('Blocked · ACTION_NOT_REGISTERED');
  await page.getByRole('button', { name: 'Send invalid input' }).click();
  await expect(probe).toHaveText('Rejected by Zod · INVALID_INPUT');
  await expect(
    page.getByRole('log', { name: 'Host action log' }),
  ).toContainText('never reach host handlers');
  const tick = async () =>
    Number(
      (await page.locator('.heartbeat').textContent())!.replace(/\D+/g, ''),
    );
  await page.getByRole('button', { name: 'Run infinite loop' }).click();
  await expect(page.locator('.viewer [role="alert"]')).toContainText(
    'interrupted',
  );
  const status = page.locator('.inspector [role="status"]');
  await expect(status).toContainText('Sandbox halted');
  await expect(status).toContainText('Worker terminated');
  const before = await tick();
  await expect.poll(tick).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(status).toContainText('Interactive', { timeout: 10000 });
  await page.getByRole('button', { name: 'Update a signal' }).click();
  await expect(page.locator('.probe strong')).toHaveText('1');
  expect(errors).toEqual([]);
});
