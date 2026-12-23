import { lazy, Suspense, useEffect, useState } from 'react';
import { Slider, Switch, ToggleGroup } from 'radix-ui';
import { HeartPulse, LoaderCircle, ShieldCheck } from 'lucide-react';
import { defineComponent, defineAction, event } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';
import SpringLab from './SpringLab';
import ThemePreview from './ThemePreview';
import SeatMap, { seatInfo } from './SeatMap';
import { OrderMenu, OrderSummary, FREE_DELIVERY, MAX_QTY } from './Order';
const Wave = lazy(() => import('./Wave'));
const Diagram = lazy(() => import('./Diagram'));
const Revenue = lazy(() => import('./Revenue'));
const loading = (
  <div className="loading">
    <LoaderCircle className="animate-spin" size={19} /> Loading component
  </div>
);
const num = z.number(),
  str = z.string(),
  seatId = str.regex(/^[1-5][A-D]$/),
  qty = num.int().min(0).max(MAX_QTY);
export const money = (x: number) =>
  x.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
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
          : value + (['%', '°', 'px'].includes(unit) ? '' : ' ') + unit;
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
    name: 'SpringLab',
    props: {
      stiffness: num.min(20).max(800),
      damping: num.min(1).max(80),
    },
    component: SpringLab,
  }),
  defineComponent({
    name: 'ThemePreview',
    props: {
      hue: num.min(0).max(360),
      chroma: num.min(0).max(100),
      radius: num.min(0).max(32),
      surface: num.int().min(0).max(2),
      contrast: num.min(1).max(21),
    },
    component: ThemePreview,
  }),
  defineComponent({
    name: 'SeatMap',
    props: {
      seat: seatId,
      taken: z.array(seatId).max(20).default([]),
      bag: z.boolean(),
      flex: z.boolean(),
      quote: str.max(80),
      onSelect: event(str),
    },
    component: SeatMap,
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
        <span>+{money(cost)}</span>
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
    name: 'OrderMenu',
    props: {
      items: z
        .array(
          z.object({
            sku: str.min(1).max(20),
            name: str.max(40),
            note: str.max(80),
            price: num.min(0).max(100),
            tag: str.max(20).optional(),
          }),
        )
        .max(10)
        .default([]),
      qtys: z.array(qty).max(10),
      onChange: event(z.array(qty).max(10)),
    },
    component: OrderMenu,
  }),
  defineComponent({
    name: 'OrderSummary',
    props: {
      count: num.int().min(0).max(200),
      subtotal: num.min(0),
      delivery: z.boolean(),
      fee: num.min(0),
      freeLeft: num.min(0),
      carrier: num.min(0),
      total: num.min(0),
      status: z.enum(['idle', 'submitting', 'confirmed', 'error']),
      orderId: str.max(24),
      eta: str.max(60),
      paid: num.min(0),
      error: str.max(120),
      onSubmit: event(),
      onReset: event(),
    },
    component: OrderSummary,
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
const fareOutput = str;
/** Fictional fare engine: window +$24, aisle +$14, front row +$40, exit row +$30. */
function fare(seat: string, bag: boolean, flex: boolean) {
  const row = Number(seat[0]);
  const { place } = seatInfo(seat);
  return (
    259 +
    (place === 'Window' ? 24 : 14) +
    (row === 1 ? 40 : row === 3 ? 30 : 0) +
    (bag ? 35 : 0) +
    (flex ? 45 : 0)
  );
}
/** Authoritative fictional price table; the model's displayed prices are never trusted. */
const menuPrices: Record<string, number> = {
  'flat-white': 5.5,
  'iced-matcha': 6,
  'ethiopia-pour': 6.5,
  'cardamom-bun': 4.5,
};
const orderOutput = z.strictObject({
  orderId: str,
  eta: str,
  total: num,
});
export const actions = [
  defineAction({
    name: 'fare',
    description: 'Quote a live fictional fare for a seat and add-ons',
    input: z.strictObject({
      seat: seatId,
      bag: z.boolean(),
      flex: z.boolean(),
    }),
    output: fareOutput,
    handler: async ({ seat, bag, flex }, { abortSignal }) => {
      // The SDK already validated the input with Zod before this runs.
      const entry: ActionEntry = {
        id: ++calls,
        name: 'fare',
        input: { seat, bag, flex },
        status: 'pending',
      };
      const start = performance.now();
      emit(entry);
      try {
        await new Promise((resolve) => setTimeout(resolve, 420));
        abortSignal.throwIfAborted();
      } catch (e) {
        emit({ ...entry, status: 'aborted' });
        throw e;
      }
      const output =
        money(fare(seat, bag, flex)) + ' · Seat ' + seat + ' available';
      emit({
        ...entry,
        output,
        ms: Math.round(performance.now() - start),
        status: fareOutput.safeParse(output).success ? 'ok' : 'invalid',
      });
      return output;
    },
  }),
  defineAction({
    name: 'placeOrder',
    description:
      'Place a fictional coffee order; the host prices it from its own menu',
    input: z.strictObject({
      items: z
        .array(
          z.strictObject({
            sku: str.min(1).max(20),
            qty: num.int().min(1).max(MAX_QTY),
          }),
        )
        .min(1)
        .max(10),
      fulfillment: z.enum(['pickup', 'delivery']),
      carrier: z.boolean(),
    }),
    output: orderOutput,
    handler: async ({ items, fulfillment, carrier }, { abortSignal }) => {
      const entry: ActionEntry = {
        id: ++calls,
        name: 'placeOrder',
        input: { items, fulfillment, carrier },
        status: 'pending',
      };
      const start = performance.now();
      emit(entry);
      try {
        await new Promise((resolve) => setTimeout(resolve, 450));
        abortSignal.throwIfAborted();
      } catch (e) {
        emit({ ...entry, status: 'aborted' });
        throw e;
      }
      const unknown = items.find((i) => !Object.hasOwn(menuPrices, i.sku));
      if (unknown) {
        emit({ ...entry, status: 'invalid', output: 'Unknown item' });
        throw Error('Unknown item ' + unknown.sku);
      }
      const subtotal = items.reduce(
        (sum, i) => sum + menuPrices[i.sku]! * i.qty,
        0,
      );
      const fee =
        fulfillment === 'delivery' && subtotal < FREE_DELIVERY ? 4 : 0;
      const output = {
        orderId: 'ORD-' + (4000 + Math.floor(Math.random() * 6000)),
        eta:
          fulfillment === 'delivery'
            ? 'Arriving in about 25 min'
            : 'Ready for pickup in 10 min',
        total: Math.round((subtotal + fee + (carrier ? 3 : 0)) * 100) / 100,
      };
      emit({
        ...entry,
        output,
        ms: Math.round(performance.now() - start),
        status: orderOutput.safeParse(output).success ? 'ok' : 'invalid',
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
