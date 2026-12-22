import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { tasks, type Task } from './tasks';
import { fixture } from './fixtures';
import type * as App from './browser';
declare global {
  interface Window {
    replay: typeof App.replay;
    snapshot: typeof App.snapshot;
  }
}
const dir = process.argv[2];
if (!dir) throw Error('Provide a generation directory or --fixtures');
const offline = dir === '--fixtures';
const bundle = await build({
  entryPoints: ['eval/browser.tsx'],
  bundle: true,
  format: 'esm',
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const worker = await readFile('dist/worker.js');
const app = Buffer.from(bundle.outputFiles[0]!.contents);
const browser = await chromium.launch();
const equal = (x: unknown, y: unknown) =>
  JSON.stringify(x) === JSON.stringify(y);
async function score(t: Task) {
  if (!tasks.some((known) => known.id === t.id)) throw Error('Unknown task ID');
  const record = offline
    ? null
    : JSON.parse(
        await readFile(dir + '/' + t.id + '.json', 'utf8').catch(
          (error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT')
              return '{"chunks":[],"error":"not attempted"}';
            throw error;
          },
        ),
      );
  const chunks: { text: string; ms: number }[] = offline
    ? fixture(t)
        .match(/.{1,9}/g)!
        .map((text, i) => ({ text, ms: i * 3 }))
    : record.chunks;
  const total = offline ? chunks.length * 3 : record.ms;
  const info = {
    id: t.id,
    model: offline ? 'fixture' : record.model,
    ms: total,
    firstContentMs: chunks[0]?.ms,
    input: record?.usage?.prompt_tokens,
    output: record?.usage?.completion_tokens,
    reasoning: record?.usage?.completion_tokens_details?.reasoning_tokens,
    chunkCount: chunks.length,
    tokens: record?.usage?.total_tokens,
    cost: record?.usage?.cost,
  };
  if (!offline && (record.finish !== 'stop' || !chunks.length))
    return {
      ...info,
      pass: false,
      reason: record.error ?? record.finish ?? 'empty',
    };
  const page = await browser.newPage({ serviceWorkers: 'block' });
  try {
    const origin = 'https://ui.test/';
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url === origin)
        return route.fulfill({
          contentType: 'text/html',
          body: '<div id="app"></div><script type="module" src="/app.js"></script>',
        });
      if (url === origin + 'app.js' || url === origin + 'worker.js')
        return route.fulfill({
          contentType: 'application/javascript',
          body: url.endsWith('/worker.js') ? worker : app,
        });
      return route.abort();
    });
    await page.goto(origin);
    await page.evaluate(({ chunks, total }) => window.replay(chunks, total), {
      chunks,
      total,
    });
    async function waitForMetric(value: number) {
      await page.waitForFunction(
        (v) => Math.abs((window.snapshot().metrics[0] ?? Infinity) - v) < 1e-6,
        value,
        { timeout: 1600 },
      );
    }
    await page
      .waitForFunction(
        (task) => {
          const current = window.snapshot();
          if (current.errors.length) return true;
          if (task.slider)
            return (
              current.interactiveMs !== null && current.metrics.length === 1
            );
          if (task.metrics)
            return current.metrics.length === task.metrics.length;
          if (task.points)
            return task.points.every(
              (line, i) => current.points[i]?.length === line.length,
            );
          return current.rows.length === task.rows?.length;
        },
        t,
        { timeout: 2000 },
      )
      .catch(() => {});
    await page.evaluate(
      () =>
        new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    const snap = await page.evaluate(() => window.snapshot());
    const source = chunks.map((c) => c.text).join('');
    const base = {
      ...info,
      ...snap,
      markupFirst:
        t.slider && !t.slider.reset
          ? source.indexOf('<Slider') >= 0 &&
            source.indexOf('<Slider') < source.indexOf('<script>')
          : undefined,
    };
    if (snap.errors.length || snap.visibleMs === null)
      return { ...base, pass: false, reason: 'render' };
    if (
      (t.points && !equal(t.points, snap.points)) ||
      (t.rows && !equal(t.rows, snap.rows)) ||
      (t.metrics && !equal(t.metrics, snap.metrics))
    )
      return { ...base, pass: false, reason: 'initial values' };
    if (t.slider) {
      const s = t.slider;
      if (snap.slider !== s.start || snap.interactiveMs === null)
        return { ...base, pass: false, reason: 'initial control' };
      try {
        await page.getByRole('slider').fill(String(s.move), { timeout: 1500 });
        await waitForMetric(s.result);
        if (s.reset) {
          await page.getByRole('button').click({ timeout: 1500 });
          await waitForMetric(t.metrics![0]!);
        }
        const after = await page.evaluate(() => window.snapshot());
        if (
          after.errors.length ||
          after.slider !== (s.reset ? s.start : s.move)
        )
          throw Error();
      } catch {
        return { ...base, pass: false, reason: 'interaction' };
      }
    }
    return { ...base, pass: true };
  } finally {
    await page.close();
  }
}
try {
  const selected: Task[] = offline
    ? tasks
    : JSON.parse(await readFile(dir + '/tasks.json', 'utf8'));
  const result = [];
  for (let i = 0; i < selected.length; i += 4) {
    for (const row of await Promise.all(selected.slice(i, i + 4).map(score))) {
      result.push(row);
      console.log(row.id, 'reason' in row ? row.reason : 'ok');
    }
  }
  if (!offline)
    await writeFile(dir + '/report.json', JSON.stringify(result, null, 2));
  console.log(
    offline ? 'Fixture checks' : 'Model checks',
    result.filter((x) => x.pass).length,
    '/',
    result.length,
  );
  if (result.some((x) => !x.pass)) process.exitCode = 1;
} finally {
  await browser.close();
}
