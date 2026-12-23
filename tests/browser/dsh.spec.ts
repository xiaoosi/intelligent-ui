import { compound, quiz, instructions } from '../../apps/dsh/src/prompt';
import { htmlTags } from '../../src/tags';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('DSH fence uses @xiaoosi/intelligent-ui-kit for early input, charts, formulas, 3D surfaces and quizzes', async ({
  page,
}) => {
  let Fence!: ComponentType<{ code: string; streaming: boolean }>;
  const slots = {
    inject(name: string, mount: () => void) {
      expect(name).toBe('conversation.chat.markdown.fence');
      mount();
    },
    register(options: { key: string }, layer: typeof Fence) {
      expect(options.key).toBe('intelligent-ui');
      Fence = layer;
    },
  };
  const loader = {
    load({
      factory,
    }: {
      factory: (r: NodeJS.Require) => {
        apply: (ctx: { slots: typeof slots }) => void;
      };
    }) {
      factory(createRequire(import.meta.url)).apply({ slots });
    },
  };
  runInNewContext(readFileSync('apps/dsh/dist/client.js', 'utf8'), {
    window: { __ModuleLoader__: loader },
  });
  await page.setContent(
    renderToStaticMarkup(createElement(Fence, { code: '', streaming: true })),
  );
  const frame = page.frameLocator('iframe');
  await expect(page.locator('iframe')).toHaveAttribute(
    'sandbox',
    'allow-scripts',
  );
  await expect(frame.locator('#root')).toBeAttached();
  async function send(code: string, streaming = true) {
    await page
      .locator('iframe')
      .evaluate(
        (el, data) =>
          (el as HTMLIFrameElement).contentWindow!.postMessage(data, '*'),
        { type: 'iui:update', code, streaming },
      );
  }

  // 1. Pre-<script> slider edit preserved + Formula (MathML) + Chart
  const code =
    '<Formula tex={"y = " + (a.value ?? 1) + "\\\\sin(x)"} /><Slider label="Amplitude" min={0} max={3} step={0.1} value={a.value ?? 1} onChange={v => a.value = v} />';
  await send(code);
  const slider = frame.getByRole('slider', { name: 'Amplitude' });
  await expect(slider).toBeEnabled();
  await expect(frame.locator('math')).toBeVisible();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('1.1');
  await send(code + '<script>const a=signal(1)</script><p>Finished</p>', false);
  await expect(frame.getByText('Finished')).toBeVisible();
  await expect(slider).toHaveValue('1.1');

  // 2. Streaming <points><item> into Chart (bar)
  const bars =
    '<Chart title="Monthly" type="bar"><points><item x="Jan" y={12} />';
  await send(bars);
  await expect(frame.locator('.iui-series rect')).toHaveCount(1);
  await send(bars + '<item x="Feb" y={23} /></points></Chart>', false);
  await expect(frame.locator('.iui-series rect')).toHaveCount(2);
  await expect(frame.locator('[role=alert]')).toHaveCount(0);

  // 3. Compound interest preset (Metric + Chart + Sliders) before <script>
  expect(instructions).toContain(htmlTags);
  expect(instructions).not.toContain('{{');
  expect(instructions).not.toContain('no Markdown fences');
  expect(instructions).toContain('```intelligent-ui');
  await send(compound.split('<script>')[0]!);
  const metric = frame.locator('.iui-metric-value');
  await expect(metric).toContainText('100,626.57');
  const rate = frame.getByRole('slider', { name: '年收益率' });
  await rate.fill('12');
  await expect(metric).toContainText('299,599.22');
  await send(compound, false);
  await expect(rate).toHaveValue('12');

  // 4. Surface3D renders cleanly inside strict CSP iframe
  await send(
    '<Surface3D title="Saddle" grid={Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>(i-2.5)**2-(j-2.5)**2))} />',
    false,
  );
  await expect(frame.locator('canvas')).toBeVisible();

  // 5. Quiz interaction works before and after <script>
  await send(quiz, false);
  await frame.getByRole('button', { name: 'go', exact: true }).click();
  await expect(frame.getByText(/再试试/)).toBeVisible();
  await frame.getByRole('button', { name: 'goes' }).click();
  await expect(frame.getByText(/答对了/)).toBeVisible();
});
