import { test, expect } from '@playwright/test';
test.use({ baseURL: 'http://127.0.0.1:4176' });
test('a drag before declaration survives the script and drives a second block', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const slider = page.getByRole('slider');
  await expect(slider).toBeEnabled();
  const initial = await slider.elementHandle();
  await slider.fill('20');
  await expect(page.locator('strong')).toHaveText('成本降幅 20%');
  await expect(page.locator('pre')).not.toContainText('signal(');
  await page.getByText('继续生成 →').click();
  await expect(page.locator('output')).toHaveText('$61,200');
  expect(await initial!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(slider).toHaveValue('20');
  await slider.fill('30');
  await expect(page.locator('output')).toHaveText('$64,300');
  await page.getByText('重置降幅', { exact: true }).click();
  await expect(slider).toHaveValue('0');
  await expect(page.locator('output')).toHaveText('$55,000');
  expect(errors).toEqual([]);
});

test('static content stays worker-free and failing scopes are isolated', async ({
  page,
}) => {
  // Let Vite resolve the same SDK entry as in the demo.
  await page.route('**/main.tsx', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
 import { createScope } from "/@fs/${process.cwd()}/dist/index.js"
 const write=(scope,content)=>scope.update({blockId:"a",content,streaming:false})
 const quiet=createScope()
 write(quiet,'<p>Hello</p>')
 quiet.dispose()
 document.body.innerText='ready'
 window.run=async code=>new Promise(resolve=>{
   const scope=createScope({onError:e=>{scope.dispose();resolve(e.message)}})
   write(scope,code)
 })
 `,
    }),
  );
  await page.goto('/');
  await expect(page.locator('body')).toHaveText('ready');
  expect(page.workers()).toHaveLength(0);
  const run = (code: string) =>
    page.evaluate(
      (code) =>
        (window as unknown as { run: (s: string) => Promise<string> }).run(
          code,
        ),
      code,
    );
  expect(
    await run('<script>const a=signal(0)</script><script>const a=1</script>'),
  ).toContain('Duplicate declaration');
  expect(
    await run('<script>function f(){return missing.value}</script>'),
  ).toContain('UNBOUND_IDENTIFIER');
  expect(
    await run('<script>function loop(){while(true){}} const x=loop()</script>'),
  ).toMatch(/interrupted|timed out/i);
});

test('nested series grow while earlier and later predictions share the current rate', async ({
  page,
}) => {
  await page.goto('/?chart');
  const slider = page.getByRole('slider');
  await expect(slider).toBeEnabled();
  await slider.fill('20');
  await expect(page.locator('strong')).toHaveText('增长率 20%');
  await page.getByText('继续生成 →').click();
  const base = page.locator('g[aria-label="原始收入"] circle');
  const projected = page.locator('g[aria-label="预测收入"] circle');
  await expect(base.first()).toBeVisible();
  expect(await base.count()).toBeLessThan(6);
  const svg = await page.locator('svg').elementHandle();
  await expect(projected.first()).toHaveAttribute('data-value', '120', {
    timeout: 10000,
  });
  await slider.fill('30');
  await expect(projected.first()).toHaveAttribute('data-value', '130');
  expect(await projected.count()).toBeLessThan(6);
  await expect(projected).toHaveCount(6);
  await expect(projected.last()).toHaveAttribute('data-value', '260');
  await expect(base.last()).toHaveAttribute('data-value', '200');
  await expect(page.getByText('重新演示')).toBeVisible();
  await slider.fill('10');
  await expect(projected.last()).toHaveAttribute('data-value', '220');
  expect(await svg!.evaluate((el) => el.isConnected)).toBe(true);
});

test('QuickJS awaits a registered host action and updates a signal twice', async ({
  page,
}) => {
  await page.goto('/?actions');
  const quote = page.getByRole('button', { name: '查询报价' });
  await quote.click({ timeout: 5000 });
  await expect(page.locator('.preview strong')).toHaveText('100 元');
  await page.getByRole('button', { name: '12 件' }).click();
  await quote.click();
  await expect(page.locator('.preview strong')).toHaveText('192 元');
  await quote.click();
  await expect(page.locator('.preview strong')).toHaveText('正在查询…');
  await page.getByRole('button', { name: '5 件' }).click();
  await page.waitForTimeout(500);
  await expect(page.locator('.preview strong')).toHaveText('点击查询报价');
});
test('concurrent scopes isolate privileges, CPU interruptions and job floods', async ({
  page,
}) => {
  await page.route('**/main.tsx', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `import "/@fs/${process.cwd()}/tests/isolated.tsx"`,
    }),
  );
  await page.goto('/');
  const blocks = page.locator('section');
  await expect(blocks.nth(2).getByRole('alert')).toHaveText(
    /interrupted|timed out/i,
  );
  await expect(blocks.nth(2).locator('p')).toHaveText('retained');
  await expect(blocks.nth(3).getByRole('alert')).toHaveText(/job quota/i);
  await blocks.nth(1).getByRole('button').click();
  await expect(blocks.nth(1).locator('strong')).toHaveText(
    'ACTION_NOT_REGISTERED',
  );
  await blocks.nth(0).getByRole('button').click();
  await expect(blocks.nth(0).locator('strong')).toHaveText('10');
});

test('zero-arg literal button setter works before script, signed literals stay worker-free, and maxWorkers is optional', async ({
  page,
}) => {
  await page.route('**/main.tsx', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `import "/@fs/${process.cwd()}/tests/tolerance.tsx"`,
    }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () =>
      (window as unknown as { quietWorkersReady?: boolean }).quietWorkersReady,
  );
  // Signed literal (-180), boolean attr, and non-tag '<' must not spawn a Worker.
  expect(page.workers()).toHaveLength(0);

  await page.evaluate(() =>
    (window as unknown as { mountQuiz: () => void }).mountQuiz(),
  );
  const goes = page.getByRole('button', { name: 'goes', exact: true });
  await expect(goes).toBeEnabled();
  await goes.click();
  await expect(page.getByRole('status')).toHaveText('goes');
  await page.getByRole('button', { name: 'finish', exact: true }).click();
  await expect(page.locator('strong')).toHaveText('42');
  await expect(page.getByRole('status')).toHaveText('goes');
  await page.getByRole('button', { name: 'double', exact: true }).click();
  await expect(page.locator('em')).toHaveText('42');

  const errors = await page.evaluate(() =>
    (window as unknown as { testMaxWorkers: () => string[] }).testMaxWorkers(),
  );
  expect(errors).toEqual(['Active worker limit']);
});
