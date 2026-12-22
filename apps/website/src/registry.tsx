import { lazy, Suspense, useEffect, useId, useState } from 'react';
import { Slider, Switch, ToggleGroup } from 'radix-ui';
import {
  HeartPulse,
  Laptop,
  LoaderCircle,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { defineComponent, defineAction, event } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';
const Wave = lazy(() => import('./Wave'));
const Diagram = lazy(() => import('./Diagram'));
const Revenue = lazy(() => import('./Revenue'));
const loading = (
  <div className="loading">
    <LoaderCircle className="animate-spin" size={19} /> Loading component
  </div>
);
const num = z.number(),
  str = z.string();
export const money = (x: number) =>
  x.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
const short = (n: number) =>
  n >= 1000000
    ? '$' + +(n / 1e6).toFixed(1) + 'm'
    : n >= 1000
      ? '$' + +(n / 1000).toFixed(1) + 'k'
      : money(n);
function Portfolio({
  years,
  payment,
  rate,
}: {
  years: number;
  payment: number;
  rate: number;
}) {
  const monthly = rate / 1200;
  const months = years * 12;
  const points = Array.from({ length: months + 1 }, (_, month) => {
    const paid = payment * month;
    const total =
      monthly === 0
        ? paid
        : (payment * (Math.pow(1 + monthly, month) - 1)) / monthly;
    return { month, paid, total };
  });
  const uid = useId().replaceAll(':', '');
  const [hover, setHover] = useState<number | null>(null);
  const last = points[months]!;
  const index =
    hover === null ? points.length - 1 : Math.min(hover, points.length - 1);
  const current = points[index];
  const max = Math.max(last.total, 1);
  const unit = 10 ** Math.floor(Math.log10(max / 4));
  const top = 4 * Math.ceil(max / 4 / unit) * unit;
  const x = (i: number) => (i / months) * 100;
  const y = (v: number) => 100 - (100 * v) / top;
  const path = (k: 'total' | 'paid') =>
    points.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[k])).join(' ');
  return (
    <section className="portfolio">
      <div className="balance">
        <div>
          <div className="caption">Projected balance</div>
          <div className="amount">{money(last.total)}</div>
        </div>
        <div className="legend">
          <span>
            <i />
            Balance
          </span>
          <span>
            <i />
            Contributions
          </span>
        </div>
      </div>
      <div className="plot">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="gridline" style={{ bottom: n * 25 + '%' }}>
            <span>{short((top * n) / 4)}</span>
          </div>
        ))}
        <div
          className="graph"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setHover(
              Math.max(
                0,
                Math.round(((e.clientX - rect.left) * months) / rect.width),
              ),
            );
          }}
          onPointerLeave={() => setHover(null)}
        >
          <svg
            role="img"
            aria-label="Projected balance and monthly contributions over time"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            width="100%"
            height="100%"
          >
            <defs>
              <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--accent)" stopOpacity=".33" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity=".025" />
              </linearGradient>
            </defs>

            <path
              d={path('total') + ' L' + x(points.length - 1) + ' 100 L0 100 Z'}
              fill={'url(#' + uid + ')'}
            />
            <path
              d={path('paid')}
              fill="none"
              stroke="var(--muted)"
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="4 4"
            />
            <path
              d={path('total')}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.7"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          {current && (
            <>
              <i
                className="point"
                style={{ left: x(index) + '%', top: y(current.total) + '%' }}
              />
              {hover !== null && (
                <div className="guide" style={{ left: x(index) + '%' }}>
                  <div className={'tip ' + (index > months / 2 ? 'flip' : '')}>
                    Month {current.month}
                    <br />
                    Balance <b>{money(current.total)}</b>
                    <br />
                    Paid in <b>{money(current.paid)}</b>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <div className="axis">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>
              {i === 0 ? 'Now' : +((years * i) / 5).toFixed(1) + 'y'}
            </span>
          ))}
        </div>
      </div>
      <div className="breakdown">
        <span>
          Contributions <b>{money(last.paid)}</b>
        </span>
        <span>
          Interest <b>{money(last.total - last.paid)}</b>
        </span>
      </div>
    </section>
  );
}
export const components = [
  defineComponent({
    name: 'Range',
    props: {
      label: str,
      min: num,
      max: num,
      value: num,
      step: num.positive(),
      unit: str,
      onChange: event(num),
    },
    component: ({ label, min, max, value, unit, step, onChange }) => {
      const show =
        unit === '$'
          ? money(value)
          : value + (['%', '°'].includes(unit) ? '' : ' ') + unit;
      return (
        <div className="control">
          <div className="flex items-center justify-between">
            <span>{label}</span>
            <output>{show}</output>
          </div>
          <Slider.Root
            className="slider"
            value={[value]}
            min={min}
            max={max}
            step={step}
            disabled={!onChange}
            onValueChange={(v) => onChange?.(v[0]!)}
          >
            <Slider.Track className="track">
              <Slider.Range className="fill" />
            </Slider.Track>
            <Slider.Thumb
              aria-label={label}
              aria-valuetext={show}
              className="thumb"
            />
          </Slider.Root>
        </div>
      );
    },
  }),
  defineComponent({
    name: 'Portfolio',
    props: {
      years: num.int().min(1).max(100),
      payment: num.positive(),
      rate: num.min(0).max(100),
    },
    component: Portfolio,
  }),
  defineComponent({
    name: 'Wave',
    props: {
      amplitude: num.min(0).max(10),
      frequency: num.min(0).max(20),
      phase: num,
    },
    component: (p) => (
      <Suspense fallback={loading}>
        <Wave {...p} />
      </Suspense>
    ),
  }),
  defineComponent({
    name: 'Revenue',
    props: { rows: z.array(z.object({ name: str, amount: num })).default([]) },
    component: (p) => (
      <Suspense fallback={loading}>
        <Revenue {...p} />
      </Suspense>
    ),
  }),
  defineComponent({
    name: 'Choice',
    props: { labels: z.array(str), value: num, onChange: event(num) },
    component: ({ labels, value, onChange }) => (
      <ToggleGroup.Root
        type="single"
        className="choice"
        value={String(value)}
        disabled={!onChange}
        onValueChange={(v) => v && onChange?.(+v)}
      >
        {labels.map((n, i) => (
          <ToggleGroup.Item key={i} value={String(i)}>
            {n}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    ),
  }),
  defineComponent({
    name: 'Diagram',
    props: {
      view: num.int().min(0).max(1),
      lines: z
        .array(z.object({ flow: str.max(160), sequence: str.max(160) }))
        .max(24)
        .default([]),
    },
    component: (p) => (
      <Suspense fallback={loading}>
        <Diagram
          source={[
            p.view ? 'sequenceDiagram' : 'flowchart LR',
            ...p.lines.map((line) => (p.view ? line.sequence : line.flow)),
          ].join('\n')}
        />
      </Suspense>
    ),
  }),
  defineComponent({
    name: 'Option',
    props: {
      label: str,
      cost: num,
      checked: z.boolean(),
      onChange: event(z.boolean()),
    },
    component: ({ label, cost, checked, onChange }) => (
      <label className="option">
        {label}
        <span>{money(cost)}</span>
        <Switch.Root
          className="switch"
          checked={checked}
          onCheckedChange={onChange}
          disabled={!onChange}
        >
          <Switch.Thumb />
        </Switch.Root>
      </label>
    ),
  }),
  defineComponent({
    name: 'Budget',
    props: { limit: num.positive(), total: num },
    component: ({ limit, total }) => (
      <div className="summary">
        <Wallet />
        <p>Three days in Kyoto</p>
        <div className="amount">{money(total)}</div>
        <progress max={limit} value={total} />
        <b>
          {money(Math.abs(limit - total))}{' '}
          {total > limit ? 'over budget' : 'remaining'}
        </b>
        <p>Includes $315 for food and transport plus two nights.</p>
      </div>
    ),
  }),
  defineComponent({
    name: 'Product',
    props: { name: str, memory: num, quote: str },
    component: ({ name, memory, quote }) => (
      <div className="summary">
        <Laptop size={40} />
        <h2>{name}</h2>
        <p>{memory} GB memory · Sample store</p>
        <b>{quote}</b>
      </div>
    ),
  }),
];
export type ActionEntry = {
  id: number;
  name: string;
  input: unknown;
  status: 'pending' | 'ok' | 'invalid' | 'aborted';
  ms?: number;
  output?: unknown;
};
const listeners = new Set<(entry: ActionEntry) => void>();
let calls = 0;
/** Subscribe to host action calls (used by the Playground inspector). */
export function onAction(fn: (entry: ActionEntry) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const emit = (entry: ActionEntry) => listeners.forEach((fn) => fn(entry));
const priceOutput = str;
export const actions = [
  defineAction({
    name: 'price',
    description: 'Look up a fictional laptop quote',
    input: z.strictObject({
      model: num.int().min(0).max(2),
      memory: num.min(8).max(64),
    }),
    output: priceOutput,
    handler: async ({ model, memory }, { abortSignal }) => {
      // The SDK already validated the input with Zod before this runs.
      const entry: ActionEntry = {
        id: ++calls,
        name: 'price',
        input: { model, memory },
        status: 'pending',
      };
      const start = performance.now();
      emit(entry);
      try {
        await new Promise((resolve) => setTimeout(resolve, 440));
        abortSignal.throwIfAborted();
      } catch (e) {
        emit({ ...entry, status: 'aborted' });
        throw e;
      }
      const output =
        money([899, 1299, 1899][model]! + 12 * (memory - 8)) + ' · In stock';
      emit({
        ...entry,
        output,
        ms: Math.round(performance.now() - start),
        status: priceOutput.safeParse(output).success ? 'ok' : 'invalid',
      });
      return output;
    },
  }),
];
function Heartbeat() {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setBeat((b) => b + 1), 250);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="heartbeat" data-beat={beat % 2}>
      <HeartPulse size={15} /> Main thread · tick {beat}
    </span>
  );
}
/** Extra component used only by the Playground sandbox test. */
export const sandboxComponents = [
  ...components,
  defineComponent({
    name: 'Probe',
    props: { status: str, count: num },
    component: ({ status, count }) => (
      <div className="summary probe">
        <ShieldCheck size={36} />
        <h2>QuickJS sandbox</h2>
        <p>
          16 MiB heap · 512 KiB stack · 50 ms per turn · no DOM, network or
          globals
        </p>
        <b className="probeStatus">{status}</b>
        <p>
          Sandbox counter <strong>{count}</strong>
        </p>
        <Heartbeat />
      </div>
    ),
  }),
];
