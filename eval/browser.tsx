import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createScope, StreamRenderer } from '../dist/index.js';
import { catalog } from './catalog';
const target = document.getElementById('app')!;
const errors: string[] = [];
const onError = (e: Error) => errors.push(e.message);
const scope = createScope({ onError });
const root = createRoot(target);
flushSync(() =>
  root.render(
    <StreamRenderer
      blockId="answer"
      scope={scope}
      components={catalog}
      onError={onError}
    />,
  ),
);
let source = '';
let start = 0;
let visibleMs: number | null = null,
  interactiveMs: number | null = null;
let partialChart = false;
const observe = () => {
  const ms = Math.round(performance.now() - start);
  if (visibleMs === null && target.querySelector('output,svg,input,tr'))
    visibleMs = ms;
  if (interactiveMs === null && target.querySelector('input:enabled'))
    interactiveMs = ms;
  if (target.querySelector('circle') && !source.includes('</LineChart>'))
    partialChart = true;
};
new MutationObserver(observe).observe(target, {
  attributes: true,
  childList: true,
  subtree: true,
});
export function replay(chunks: { ms: number; text: string }[], total: number) {
  start = performance.now();
  return new Promise<void>((done) => {
    for (const c of chunks)
      setTimeout(() => {
        source += c.text;
        scope.update({ blockId: 'answer', content: source, streaming: true });
      }, c.ms);
    setTimeout(() => {
      scope.finish();
      done();
    }, total);
  });
}
export function snapshot() {
  return {
    errors: [
      ...errors,
      ...Array.from(
        target.querySelectorAll('[role=alert]'),
        (n) => n.textContent,
      ),
    ],
    visibleMs,
    interactiveMs,
    partialChart,
    metrics: Array.from(target.querySelectorAll('output'), (n) =>
      Number(n.textContent),
    ),
    rows: Array.from(target.querySelectorAll('tr'), (tr) => [
      tr.cells[0]?.textContent,
      Number(tr.cells[1]?.textContent),
    ]),
    points: Array.from(target.querySelectorAll('svg g[aria-label]'), (g) =>
      Array.from(g.querySelectorAll('circle'), (p) =>
        Number(p.getAttribute('data-value')),
      ),
    ),
    slider: target.querySelector('input')?.valueAsNumber,
  };
}
Object.assign(window, { replay, snapshot });
