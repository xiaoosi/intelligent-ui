import { test, expect } from '@playwright/test';
test.use({ baseURL: 'http://127.0.0.1:4194', reducedMotion: 'reduce' });
test('chart-first streaming, replay and theme switching preserve working controls', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Sine wave', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  const amplitude = page.getByRole('slider', { name: 'Amplitude' });
  const output = page.locator('.control output').first();
  await expect(page.locator('.katex')).toContainText('1.5');
  await expect(amplitude).toHaveAttribute('tabindex', '0');
  await amplitude.press('ArrowRight');
  await expect(output).toHaveText('1.6');
  await expect(page.locator('.katex')).toContainText('1.6');
  await page.getByLabel('Toggle theme').click();
  await expect(page.locator('html')).toHaveClass('dark');
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('.answer strong')).toHaveText('sin(x)');
  await expect(amplitude).toHaveCount(0);
  await expect(output).toHaveText('1.5', { timeout: 10000 });
  await expect(amplitude).toHaveAttribute('tabindex', '0');
  await page.getByRole('button', { name: 'Pause' }).click();
  await amplitude.press('ArrowRight');
  await expect(output).toHaveText('1.6');
  await expect(page.locator('.katex')).toContainText('1.6');
  await expect(page.getByRole('slider', { name: 'Phase' })).toHaveCount(0);
  await page.getByLabel('Playback speed').click();
  await page.getByRole('menuitem', { name: 'Instant' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('button', { name: 'Replay' })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Phase' })).toBeVisible();
  // signal(1.5) arrived after the drag, but the pre-<script> edit is kept.
  await expect(output).toHaveText('1.6');
  await expect(page.locator('.katex')).toContainText('1.6');
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.cm-content')).toContainText(
    'signal(1.5)',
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

  await sample('Spring lab');
  const settle = page.locator('.springStats div').first().locator('dd');
  const overshoot = page.locator('.springStats div').nth(1).locator('dd');
  await expect(settle).toHaveText('771 ms');
  await expect(overshoot).toHaveText('22.7%');
  await expect(page.getByRole('radio', { name: 'Bouncy' })).toHaveAttribute(
    'data-state',
    'on',
  );
  await expect(page.locator('.springDots i')).toHaveCount(17);
  await expect(page.locator('.springCss')).toContainText('linear(0, ');
  await page.getByRole('radio', { name: 'Snappy' }).click();
  await expect(page.getByRole('slider', { name: 'Stiffness' })).toHaveAttribute(
    'aria-valuenow',
    '380',
  );
  await expect(overshoot).not.toHaveText('22.7%');
  await expect(settle).not.toHaveText('771 ms');
  const snappy = await settle.textContent();
  const stiffness = page.getByRole('slider', { name: 'Stiffness' });
  await expect(stiffness).toHaveAttribute('tabindex', '0');
  await stiffness.press('ArrowLeft');
  await expect(settle).not.toHaveText(snappy!);
  // A custom stiffness no longer matches any preset.
  await expect(page.locator('.choice [data-state="on"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Rerun motion' }).click();
  await expect(page.locator('.springRun')).toHaveCount(2);

  await sample('Theme studio');
  const ratio = page.getByLabel('Contrast ratio');
  await expect(ratio).toHaveText('5.4:1');
  await expect(page.locator('.themeGrades .pass')).toHaveText('AA');
  const hue = page.getByRole('slider', { name: 'Accent hue' });
  await expect(hue).toHaveAttribute('tabindex', '0');
  await hue.press('Home');
  await expect(ratio).toHaveText('7.5:1');
  await expect(page.locator('.themeGrades .pass')).toHaveCount(2);
  await hue.press('PageUp');
  await hue.press('PageUp');
  await expect(ratio).not.toHaveText('7.5:1');
  await page.getByRole('radio', { name: 'Ink' }).click();
  await expect(page.locator('.themeCanvas')).toHaveCSS(
    'background-color',
    'rgb(29, 27, 24)',
  );
  await expect(ratio).not.toHaveText('5.4:1');
  const radius = page.getByRole('slider', { name: 'Corner radius' });
  await expect(radius).toHaveAttribute('tabindex', '0');
  await radius.press('End');
  await expect(page.locator('.themeButton')).toHaveCSS('border-radius', '20px');

  await sample('Seat picker');
  await expect(page.locator('.passSeat')).toHaveText('2A');
  await page.getByRole('button', { name: /^Seat 3D/ }).click();
  await expect(page.locator('.passSeat')).toHaveText('3D');
  await expect(page.locator('.passFields')).toContainText('Exit row');
  await expect(page.getByRole('button', { name: /^Seat 4A/ })).toBeDisabled();
  await sample('Check live fare');
  await expect(page.locator('.passQuote')).toHaveText(
    '$348 · Seat 3D available',
  );
  await page.getByRole('switch').nth(1).click();
  await expect(page.locator('.passQuote')).toHaveText('Fare not checked yet');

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
  expect(errors).toEqual([]);
});
test('runs edited source, reports parse errors, resets and supports small screens', async ({
  page,
}) => {
  await page.goto('/#playground/waves');
  await page.getByText('Prompt', { exact: true }).click();
  await expect(page.locator('.cm-content')).toContainText('Return only');
  await page.getByText('Source', { exact: true }).click();
  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('<p>Edited example</p>');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.viewer')).toHaveText('Edited example');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('<p>Incomplete');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Incomplete UI source');
  await page.getByLabel('Reset source').click();
  await expect(page.locator('.katex')).toContainText('1.5');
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
      'Spring lab',
      'Theme studio',
      'Seat picker',
      'Analytics',
      'Architecture',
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
  await page.goto('/#playground/waves');
  const run = async (text: string) => {
    await page.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText(text);
    await page.getByRole('button', { name: 'Play', exact: true }).click();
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

test('playground sidebar lists examples only and Components tab shows registered schemas', async ({
  page,
}) => {
  await page.goto('/#playground/waves');
  await expect(page.locator('aside')).not.toContainText('DSH Web');
  await expect(page.locator('aside')).not.toContainText('Components');
  await page
    .locator('.sourcePane')
    .getByRole('button', { name: 'Components', exact: true })
    .click();
  await expect(page.locator('.catalogPane')).toContainText('Wave');
  await expect(page.locator('.catalogPane')).toContainText('SeatMap');
  await expect(page.locator('.catalogPane')).toContainText('onClick()');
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
    'signal(1.5)',
    'computed()',
    'actions.fare',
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
    matrix.getByRole('row', { name: /Streaming rendering/ }),
  ).toContainText('Incremental + pre-<script> edits');

  const steps = page.locator('#start .step');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toContainText('defineComponent');
  await expect(steps.nth(1)).toContainText(
    'generatePrompt(components, actions)',
  );
  await expect(steps.nth(2)).toContainText('<StreamRenderer content={text}');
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
  await page.goto('/#playground/seats');
  const status = page.locator('.inspector [role="status"]');
  await expect(status).toContainText('Interactive');
  await expect(status).toContainText('Active Worker · Isolated VM');
  await expect(page.getByLabel('Bridged React stack')).toContainText(
    'Host Action · Zod',
  );
  const log = page.getByRole('log', { name: 'Host action log' });
  await expect(log).toContainText(
    'Press “Check live fare” to call actions.fare()',
  );
  await page.getByRole('button', { name: /^Seat 2A/ }).click();
  await page.getByRole('button', { name: 'Check live fare' }).click();
  await expect(log).toContainText(
    'actions.fare({ seat: "2A", bag: true, flex: false })',
  );
  await expect(log).toContainText(
    /Zod OK → \d+ms → "\$318 · Seat 2A available"/,
  );
  await page.getByRole('button', { name: /^Seat 3D/ }).click();
  await page.getByRole('switch').nth(1).click();
  await expect(page.getByRole('switch').nth(1)).toHaveAttribute(
    'data-state',
    'checked',
  );
  await page.getByRole('button', { name: 'Check live fare' }).click();
  await expect(log).toContainText(
    'actions.fare({ seat: "3D", bag: true, flex: true })',
  );
  await expect(log).toContainText(
    /Zod OK → \d+ms → "\$393 · Seat 3D available"/,
  );
  await expect(page.locator('.passQuote')).toHaveText(
    '$393 · Seat 3D available',
  );

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.sourcePane .cm-streamCursor')).toBeVisible();
  await expect(page.locator('.sourcePane .cm-pending').first()).toBeVisible();
  await expect(page.locator('.scriptBadge')).toHaveText('No <script> yet');
  await expect(status).toContainText('Markup streaming');
  // The seat map is clickable before <script> arrives (direct setter).
  const seat5c = page.getByRole('button', { name: /^Seat 5C/ });
  await expect(seat5c).toBeEnabled({ timeout: 10000 });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('.scriptBadge')).toHaveText('No <script> yet');
  await seat5c.click();
  await expect(page.locator('.passSeat')).toHaveText('5C');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Check live fare' }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.scriptBadge')).toHaveText('<script> arrived', {
    timeout: 10000,
  });
  await expect(status).toContainText('Script executing');
  await expect(status).toContainText('Interactive', { timeout: 10000 });
  await expect(page.locator('.sourcePane .cm-streamCursor')).toHaveCount(0);
  // signal("2A") arrived later, but the early click is kept.
  await expect(page.locator('.passSeat')).toHaveText('5C');

  await page.getByRole('button', { name: 'Sine wave', exact: true }).click();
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
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(status).toContainText('Interactive', { timeout: 10000 });
  await page.getByRole('button', { name: 'Update a signal' }).click();
  await expect(page.locator('.probe strong')).toHaveText('1');
  expect(errors).toEqual([]);
});

test('order checkout streams the menu, prices locally and places a typed order', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#playground/waves');
  await page
    .getByRole('button', { name: 'Order checkout', exact: true })
    .click();
  await expect(page).toHaveURL(/#playground\/order$/);
  // The homepage strip keeps its six examples.
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Order checkout', exact: true }),
  ).toHaveCount(0);

  await page.goto('/#playground/order');
  const menu = page.getByRole('region', { name: 'Menu' });
  const summary = page.locator('.ticket');
  const total = summary.locator('.ticketTotal dd');
  const log = page.getByRole('log', { name: 'Host action log' });
  await expect(menu.locator('.menuItem')).toHaveCount(4);
  await expect(menu).toContainText('Flat White');
  await expect(menu).toContainText('$5.50');
  await expect(log).toContainText(
    'Press “Place order” to call actions.placeOrder()',
  );
  await expect(summary).toContainText('Subtotal · 2 items');
  await expect(total).toHaveText('$11.50');
  await expect(
    page.getByRole('button', { name: 'Remove Ethiopia Pour-Over' }),
  ).toBeDisabled();

  await page.getByRole('button', { name: 'Add Flat White' }).click();
  await expect(page.getByLabel('Flat White count')).toHaveText('2');
  await expect(summary).toContainText('Subtotal · 3 items');
  await expect(total).toHaveText('$17.00');

  await page.getByRole('radio', { name: 'Delivery · 25 min' }).click();
  await expect(summary.locator('.ticketFee')).toHaveText('$4.00');
  await expect(total).toHaveText('$21.00');
  await expect(summary).toContainText('Add $8.00 more for free delivery');
  const pour = page.getByRole('button', { name: 'Add Ethiopia Pour-Over' });
  await pour.click();
  await pour.click();
  await expect(summary).toContainText('Free delivery unlocked');
  await expect(summary.locator('.ticketFee')).toHaveText('Free');
  await expect(total).toHaveText('$30.00');
  await page.getByRole('switch').click();
  await expect(total).toHaveText('$33.00');

  await page.getByRole('button', { name: 'Place order · $33.00' }).click();
  await expect(
    page.getByRole('button', { name: /Placing order/ }),
  ).toBeDisabled();
  const receipt = page.getByRole('region', { name: 'Order receipt' });
  await expect(receipt.locator('.ticketId')).toHaveText(/^#ORD-\d{4}$/);
  await expect(receipt).toContainText('$33.00');
  await expect(log).toContainText(
    'actions.placeOrder({ items: [{ sku: "flat-white", qty: 2 }, { sku: "iced-matcha", qty: 1 }, { sku: "ethiopia-pour", qty: 2 }], fulfillment: "delivery", carrier: true })',
  );
  await expect(log.locator('li.ok')).toContainText(
    /Zod OK → \d+ms → \{ orderId: "ORD-\d{4}", eta: "Arriving in about 25 min", total: 33 \}/,
  );
  // Editing the cart after confirming returns to a fresh, re-submittable total.
  await page.getByRole('button', { name: 'Add Cardamom Bun' }).click();
  await expect(receipt).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Place order · $37.50' }),
  ).toBeEnabled();

  // A pre-<script> stepper click survives signal([1, 1, 0, 0]).
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const matcha = page.getByRole('button', { name: 'Add Iced Matcha' });
  await expect(matcha).toBeEnabled({ timeout: 10000 });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('.scriptBadge')).toHaveText('No <script> yet');
  await matcha.click();
  await expect(page.getByLabel('Iced Matcha count')).toHaveText('2');
  await page.getByLabel('Playback speed').click();
  await page.getByRole('menuitem', { name: 'Instant' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.inspector [role="status"]')).toContainText(
    'Interactive',
    { timeout: 10000 },
  );
  await expect(page.getByLabel('Iced Matcha count')).toHaveText('2');
  await expect(page.getByLabel('Flat White count')).toHaveText('1');
  await expect(summary).toContainText('Subtotal · 3 items');
  await expect(total).toHaveText('$17.50');
  expect(errors).toEqual([]);
});
