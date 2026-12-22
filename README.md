# Intelligent UI

**English** · [简体中文](./README.zh-CN.md)

**Stream interactive React UI inline inside AI replies.** Bridge your existing React & CSS ecosystem with reactive component state, typed host actions, and a full QuickJS-WASM Worker sandbox — usable before the model finishes generating.

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[Live Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Quick Start](#quick-start) · [API](#api) · [SDK Guide](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![The amplitude slider moves from 1.5 to 2.6 before the other controls arrive. The sine wave keeps its new height as frequency and phase change.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**Watch the first slider.** Pause mid-stream and drag amplitude from `1.5` to `2.6`. When the model later outputs `const a = signal(1.5)`, the wave keeps your `2.6`. [Try it live at 0.5×](https://xiaoosi.github.io/intelligent-ui/#playground/waves).

**Explore live examples** · [Sine wave (`Mafs` + `KaTeX` + `Radix`)](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Revenue (`Recharts`)](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [Payment flow (`Mermaid`)](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [Laptop quote (`Host Action`)](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [Kyoto budget (`Signals`)](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [English quiz (`HTML` + `Signals`)](https://xiaoosi.github.io/intelligent-ui/#playground/quiz)

---

## Why Intelligent UI?

Most generative UI setups force an awkward trade-off: **iframe HTML artifacts** wait until generation finishes and sever your design system, while **static JSON UI** cannot express local interactions without round-tripping back to the model.

Intelligent UI is built specifically for **inline interactive blocks inside AI chat streams**:

| Capability                       | HTML / `<iframe>` Artifacts                    | Static JSON UI                         | **Intelligent UI**                                                            |
| -------------------------------- | ---------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| **React & CSS ecosystem**        | Isolated iframe; duplicates CSS & breaks theme | Host components, no local script logic | **Native React & CSS on the main thread** (Radix, Recharts, Tailwind, themes) |
| **Interactive while streaming**  | Waits for complete HTML/JS                     | Progressive display, limited controls  | **Operate controls before `<script>` arrives; user edits survive**            |
| **Component-to-component sync**  | Ad-hoc DOM scripts                             | Re-prompt LLM or hardcode host glue    | **Built-in `signal()` & `computed()` — zero extra LLM calls**                 |
| **Controlled host capabilities** | Fragile `postMessage` plumbing                 | Fixed callbacks only                   | **Zod-validated `defineAction` (input/output, timeout, `AbortSignal`)**       |
| **Sandboxed model logic**        | Browser iframe boundary                        | No script runtime                      | **Dedicated QuickJS-WASM Web Worker with strict quotas**                      |

---

## How It Works

The model emits lightweight streaming markup (HTML tags, your registered component tags, and a small reactive `<script>`). Your app keeps full ownership of React rendering, CSS styling, and host permissions:

```mermaid
flowchart LR
  LLM["LLM Token Stream<br/>HTML + Component Tags + Script"] --> Compiler["Incremental Compiler<br/>Chunk-Invariant AST"]
  Compiler -->|"Validated Props &amp; Events"| React["Main Thread: Your React &amp; CSS<br/>Radix · Recharts · Mafs · Mermaid · Tailwind"]
  Compiler -->|"Signals, Expressions &amp; Scripts"| Sandbox["Web Worker: QuickJS-WASM Sandbox<br/>16 MiB Heap · 50 ms CPU · Zero DOM/Net"]
  React <-->|"Typed Events &amp; Fine-Grained Updates"| Sandbox
  Sandbox <-->|"Zod Input/Output · Timeout · AbortSignal"| Actions["Scoped Host Actions<br/>Pricing · Search · Internal APIs"]
```

- **Bridge your React & CSS ecosystem directly.** Wrap any existing component (`Radix UI`, `shadcn/ui`, `Recharts`, `Mafs`, `KaTeX`, `Mermaid`, Tailwind, CSS variables) once with `defineComponent`. Streamed UI inherits your app’s theme, dark mode, fonts, and accessibility natively.
- **Interactive before generation finishes.** Direct setters (`v => a.value = v`, `() => answer.value = "goes"`) activate before `<script>` arrives and preserve user input. Array props stream `<item>` by `<item>` into live charts and diagrams.
- **Reactive component sync, locally.** `signal()` and `computed()` link sliders, toggles, readouts, and charts instantaneously with zero extra model requests.
- **Scoped, type-safe host Actions.** Expose specific capabilities with `defineAction`. Every call is validated in both directions with Zod, bounded by timeouts and `AbortSignal`, and rejects with fixed error codes instead of leaking host internals.
- **Full QuickJS-WASM + Worker sandbox.** Model expressions and scripts never run on the main thread and have zero DOM or network access. Static markup spawns zero Workers.

---

## Quick Start

Only **4 primitives** cover almost every integration: `defineComponent`, `defineAction`, `generatePrompt`, and `<StreamRenderer />`.

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

### 1. Register your React components & render a stream

Paste this into `src/App.tsx` in any Vite React + TypeScript project and run `npm run dev` (no API key needed). Drag the slider to **4**, then click **Receive rest of stream** — the peak-to-peak readout becomes **8**, preserving your edit.

```tsx
import { useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

// Bridge any React component (Radix, Recharts, Tailwind, etc.)
const Range = defineComponent({
  name: 'Range',
  description: 'Numeric slider control',
  props: {
    value: z.number(),
    onChange: event(z.number()),
  },
  component: ({ value, onChange }) => (
    <input
      type="range"
      min={1}
      max={5}
      aria-label="Amplitude"
      value={value}
      disabled={!onChange}
      onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
    />
  ),
});

const components = [Range];

// Simulated two-chunk LLM output
const chunk1 = `
  <p>Amplitude: {a.value ?? 2}</p>
  <Range value={a.value ?? 2} onChange={v => a.value = v} />
`;
const chunk2 = `
  <script>
    const a = signal(2)
    const peakToPeak = computed(() => 2 * a.value)
  </script>
  <p>Peak to peak: {peakToPeak.value}</p>
`;

export default function App() {
  const [done, setDone] = useState(false);
  return (
    <>
      <StreamRenderer
        components={components}
        content={done ? chunk1 + chunk2 : chunk1}
        streaming={!done}
      />
      <button disabled={done} onClick={() => setDone(true)}>
        Receive rest of stream
      </button>
    </>
  );
}
```

### 2. Add scoped host Actions

Expose backend queries or app capabilities with `defineAction` and pass them directly to `<StreamRenderer />`. Inputs and outputs are validated by Zod on the host side before touching your handler.

```tsx
import { defineAction, StreamRenderer } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';

const quote = defineAction({
  name: 'quote',
  description: 'Calculate a live seat quote',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }, { abortSignal }) => {
    // Runs on the trusted host — enforce auth, rate limits & confirmation here
    return { total: seats * 12 };
  },
});

// Model script calls: const res = await actions.quote({ seats: seats.value })
<StreamRenderer
  components={components}
  actions={[quote]}
  content={text}
  streaming={!done}
/>;
```

### 3. Stream array data progressively (`<item>`)

For components with array props like `rows: z.array(z.object({ label: z.string(), value: z.number() })).default([])`, models can emit each item as a child tag. The chart renders January before February finishes streaming:

```jsx
<Chart>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Chart>
```

### 4. Connect any LLM

Feed the same `components` and `actions` to `generatePrompt` and stream cumulative text into `<StreamRenderer />`. Works with any model provider or transport.

```ts
import { generatePrompt } from '@xiaoosi/intelligent-ui';

export const systemInstructions = generatePrompt(components, actions);

export async function readReply(
  deltas: AsyncIterable<string>,
  onUpdate: (text: string, done: boolean) => void,
) {
  let text = '';
  for await (const delta of deltas) {
    text += delta;
    onUpdate(text, false);
  }
  onUpdate(text, true);
}
```

Render `<StreamRenderer key={replyId} content={text} streaming={!done} components={components} actions={actions} />`. Keep `replyId` stable while streaming; change it when regenerating a reply.

---

## API

Four small primitives cover the entire primary workflow:

### `defineComponent({ name, description?, props, component })` & `event(...schemas)`

Registers a React component for both runtime validation and prompt generation.

```ts
const Slider = defineComponent({
  name: 'Slider', // Capitalized tag name
  description: 'Select a number',
  props: {
    value: z.number().min(0).max(100), // Zod schema -> validated prop
    onChange: event(z.number()),       // Positional callback args; undefined until ready
  },
  component: ({ value, onChange }) => (/* your React component */),
});
```

### `defineAction({ name, description?, input, output, handler })`

Registers a typed host capability callable via `await actions.<name>(input)` from inside the QuickJS sandbox.

```ts
const lookup = defineAction({
  name: 'lookup',
  input: z.strictObject({ id: z.string() }),
  output: z.object({ price: z.number() }),
  handler: async (input, { abortSignal, userId }) => ({ price: 99 }),
});
```

### `generatePrompt(components, actions?)`

Returns the system instruction string describing registered tags, Zod input schemas, positional event arguments, streaming `<item>` structure, and available actions. Makes no network requests.

### `<StreamRenderer />`

Renders cumulative model markup incrementally with automatic lifecycle management.

| Prop              | Type                   | Description                                                                        |
| ----------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| `content`         | `string`               | Cumulative markup received so far.                                                 |
| `streaming`       | `boolean`              | `true` while tokens are arriving; `false` when complete (default `false`).         |
| `components`      | `Definition[]`         | Registered React components (optional; HTML subset works out of the box).          |
| `actions`         | `Action[]`             | Optional host actions exposed to `actions.*` inside the sandbox.                   |
| `onError`         | `(err: Error) => void` | Optional callback for compile, sandbox, or component render errors.                |
| `userId`          | `string`               | Optional user identifier forwarded to action handlers.                             |
| `actionTimeoutMs` | `number`               | Per-action timeout in milliseconds (default `15000`).                              |
| `maxWorkers`      | `number`               | Optional cap on concurrent Workers across the SDK instance (unlimited by default). |

### Markup & Script Cheat Sheet (what the model outputs)

- **State & derived values:** `const x = signal(2)` and `const y = computed(() => x.value * 3)` inside `<script>`, read via `.value`.
- **Pre-declaration interaction:** `{x.value ?? 2}`, `onChange={v => x.value = v}`, and `onClick={() => choice.value = "a"}` work _before_ `<script>` arrives.
- **Host actions:** `try { const r = await actions.quote({ seats: x.value }) } catch { ... }` inside `async function`.

<details>
<summary><strong>Advanced: Sharing state across multiple Markdown blocks (<code>createScope</code>)</strong></summary>

Most apps only need `<StreamRenderer content={text} ... />`. Use `createScope` only when a single AI reply contains **multiple separate UI blocks separated by Markdown prose** that need to share `signal()` state (for example, controls in block 1 driving a chart in block 2):

```tsx
const scope = createScope({ components, actions, onError });
scope.update({ blockId: 'controls', content: block1Text, streaming: true });
scope.update({ blockId: 'chart', content: block2Text, streaming: true });
// ...when done:
scope.finish();
// ...on unmount:
scope.dispose();

// Render each block inside your Markdown renderer:
<StreamRenderer scope={scope} blockId="controls" />
<StreamRenderer scope={scope} blockId="chart" />
```

See the [SDK Guide](./docs/sdk.md) for full details on scopes, streaming data tags, and diagnostics.

</details>

---

## Full Example: Streaming Sine Wave

<details>
<summary><strong>Copy-paste React app reproducing the sine-wave GIF</strong></summary>

Save the simulated model output as `src/wave.txt`:

```jsx
<p>The dashed curve is <strong>sin(x)</strong>. Compare it with the orange curve.</p>
<Wave amplitude={a.value ?? 1.5} frequency={b.value ?? 1} phase={c.value ?? 30} />

<p>Try changing the height, spacing and horizontal shift.</p>
<Range label="Amplitude" min={0} max={3} step={0.1}
  value={a.value ?? 1.5} onChange={v => a.value = v} />
<Range label="Frequency" min={0.5} max={4} step={0.1}
  value={b.value ?? 1} onChange={v => b.value = v} />
<Range label="Phase (°)" min={-180} max={180} step={5}
  value={c.value ?? 30} onChange={v => c.value = v} />

<script>
  const a = signal(1.5)
  const b = signal(1)
  const c = signal(30)
</script>
```

Replace `src/App.tsx` with this standalone app (the [Playground version](./apps/website/src/Wave.tsx) bridges `Mafs` and `KaTeX`):

```tsx
import { useEffect, useState } from 'react';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';
import { z } from 'zod';
import text from './wave.txt?raw';

const Wave = defineComponent({
  name: 'Wave',
  props: { amplitude: z.number(), frequency: z.number(), phase: z.number() },
  component: ({ amplitude, frequency, phase }) => {
    function plot(a: number, b: number, degrees: number) {
      return Array.from({ length: 601 }, (_, i) => {
        const x = (i - 300) / 50;
        const y = a * Math.sin(b * x + (degrees * Math.PI) / 180);
        return [i, 100 - y * 30].join(',');
      }).join(' ');
    }
    return (
      <svg
        viewBox="0 0 600 200"
        width="100%"
        fill="none"
        aria-label="Sine waves"
      >
        <polyline points={plot(1, 1, 0)} stroke="gray" strokeDasharray="4 3" />
        <polyline
          points={plot(amplitude, frequency, phase)}
          stroke="#d84820"
          strokeWidth="3"
        />
      </svg>
    );
  },
});

const Range = defineComponent({
  name: 'Range',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    step: z.number(),
    value: z.number(),
    onChange: event(z.number()),
  },
  component: ({ label, onChange, ...props }) => (
    <label style={{ display: 'block' }}>
      {label}
      <input
        type="range"
        {...props}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
      {props.value}
    </label>
  ),
});

const components = [Wave, Range];

export default function App() {
  const [end, setEnd] = useState(0);
  useEffect(() => {
    let cursor = 0;
    const timer = setInterval(() => {
      cursor = Math.min(text.length, cursor + 6);
      setEnd(cursor);
      if (cursor === text.length) clearInterval(timer);
    }, 60);
    return () => clearInterval(timer);
  }, []);
  return (
    <StreamRenderer
      content={text.slice(0, end)}
      streaming={end < text.length}
      components={components}
    />
  );
}
```

</details>

---

## DeepSeek Harness Plugin

Want inline interactive blocks in [DeepSeek Harness Web](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui) (`0.3.0-rc.4`) out of the box? Install the [DSH Web plugin](./apps/dsh) to render `intelligent-ui` fenced code blocks between Markdown paragraphs:

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
```

Try its built-in examples in the Playground: [English quiz](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) · [Compound interest](https://xiaoosi.github.io/intelligent-ui/#playground/compound).

---

## Runtime, Security & Development

- **Requirements:** React 18.2 or 19, module Web Workers, and WebAssembly.
- **Sandbox quotas:** Each QuickJS VM enforces a 16 MiB heap cap, 512 KiB stack limit, 50 ms CPU interrupt per command batch, 128 pending microtasks, and 64 KiB patch budget.
- **Alpha security note:** CSS styling is host policy (not isolated by the SDK). Registered actions can be invoked by model scripts without a click — always enforce authorization, rate limits, and confirmation in host handlers. See [Limits & Diagnostics](./docs/sdk.md#limits-and-diagnostics).
- **Local development** (Node.js 22+ & pnpm):
  ```sh
  pnpm install --frozen-lockfile
  pnpm dev        # Website & Playground
  pnpm dev:demo   # SDK examples
  pnpm check      # Format, build, typecheck & unit tests
  ```
