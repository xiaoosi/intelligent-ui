import { compound, quiz, instructions } from '../../apps/dsh/src/prompt';
import { htmlTags } from '../../src/tags';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('DSH fence keeps early input, resets replaced replies and streams bar rows', async ({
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
  const code =
    '<Wave amplitude={a.value ?? 1} frequency={2} /><Range label="Amplitude" min={0} max={3} step={0.1} value={a.value ?? 1} onChange={v => a.value = v} />';
  await send(code);
  const slider = frame.getByRole('slider');
  await expect(slider).toBeEnabled();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('1.1');
  await send(code + '<script>const a=signal(1)</script><p>Finished</p>', false);
  await expect(frame.getByText('Finished')).toBeVisible();
  await expect(slider).toHaveValue('1.1');
  const bars = '<Bars><rows><item label="Jan" value={12}/>';
  await send(bars);
  await expect(frame.locator('meter')).toHaveCount(1);
  await send(bars + '<item label="Feb" value={23}/></rows></Bars>', false);
  await expect(frame.locator('meter')).toHaveCount(2);
  await expect(frame.locator('[role=alert]')).toHaveCount(0);

  expect(instructions).toContain(htmlTags);
  await send(compound.split('<script>')[0]!);
  const total = frame.locator('.iui-readout strong');
  await expect(total).toContainText('100,626.57');
  const rate = frame.getByRole('slider', { name: '年收益率（%）' });
  await rate.fill('12');
  await expect(total).toContainText('299,599.22');
  await send(compound, false);
  await expect(rate).toHaveValue('12');
  const line = '<LineChart><points><item x={0} y={-4} />';
  await send(line);
  await expect(total).toHaveText('-4');
  await send(line + '<item x={1} y={5}/></points></LineChart>', false);
  await expect(total).toHaveText('5');
  await send(quiz, false);
  await frame.getByRole('button', { name: 'go', exact: true }).click();
  await expect(frame.getByText(/再试试/)).toBeVisible();
  await frame.getByRole('button', { name: 'goes' }).click();
  await expect(frame.getByText(/答对了/)).toBeVisible();
});
