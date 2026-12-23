# Intelligent UI

**English** · [简体中文](./README.zh-CN.md)

**Stream interactive React UI inline inside AI replies.** Bridge your existing React & CSS ecosystem with reactive component state, typed host actions, and a QuickJS-WASM Worker sandbox — interactive before the model finishes generating.

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[Live Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Quick Start](#quick-start) · [API](#api) · [SDK Guide](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![Playground split view: left pane streams markup with a live cursor before <script> arrives; right pane renders bridged Mafs, KaTeX and Radix components. Amplitude moves from 1.5 to 2.6 mid-stream, survives const a = signal(1.5), and switches natively to dark mode via host CSS.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**Left: streaming markup before `<script>` arrives. Right: real `Mafs` + `KaTeX` + `Radix UI` components + QuickJS Inspector.** Pause mid-stream, drag amplitude from `1.5` to `2.6`, resume as `const a = signal(1.5)` arrives (keeping `2.6`), then toggle dark mode to see host CSS restyle every streamed component natively. [Try it live](https://xiaoosi.github.io/intelligent-ui/#playground/waves).

**Explore live examples** · [Sine wave (`Mafs` + `KaTeX` + `Radix`)](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Revenue (`Recharts`)](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [Payment flow (`Mermaid`)](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [Laptop quote (`Host Action`)](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [Kyoto budget (`Signals`)](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [Sandbox isolation](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox)

---

## Why Intelligent UI?

Existing generative UI approaches come with structural trade-offs: **HTML / `<iframe>` artifacts** run in an isolated document and cannot directly reuse your React component library or CSS theme (reloading `srcdoc` mid-stream also resets user state); **static JSON UI** reuses host components, but lacks local reactive scripts without extra model round trips or hardcoded host glue.

Intelligent UI is built specifically for **inline interactive blocks inside AI chat streams**:

| Capability                       | HTML / `<iframe>` Artifacts                                           | Static JSON UI                                      | **Intelligent UI**                                                                                           |
| -------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **React & CSS ecosystem**        | Isolated document; cannot reuse host React components or CSS theme    | Reuses host components, no local script logic       | **Native support for your React component & CSS ecosystem**                                                  |
| **Streaming rendering**          | Partial (`srcdoc` reloads wipe state; no pre-declaration state model) | Progressive display, no local pre-declaration state | **Incremental rendering with pre-declaration interactivity (edits survive `<script>`) & `<item>` streaming** |
| **Component-to-component sync**  | Ad-hoc DOM scripts inside the frame                                   | Re-prompt LLM or hardcode host glue                 | **Safe JS sandbox with full JS computation & reactive `signal()` / `computed()` — zero extra LLM calls**     |
| **Controlled host capabilities** | Fragile `postMessage` plumbing                                        | Fixed static callbacks                              | **Zod-validated `defineAction`**                                                                             |
| **Sandboxed model logic**        | Browser iframe boundary                                               | No script runtime                                   | **Dedicated QuickJS-WASM Web Worker with strict quotas**                                                     |

---

## Architecture

```mermaid
flowchart TD
  Stream["Streamed Markup"] --> Compiler["Incremental Compiler"]

  Compiler -->|"HTML &lt;tag&gt;"| HTML["HTML Allowlist"]
  Compiler -->|"Registered &lt;Component&gt;"| Zod["Zod Props &amp; Streaming &lt;item&gt;"]
  Compiler -->|"Bindings &amp; &lt;script&gt;"| VM["QuickJS Worker (Signals)"]

  HTML --> React["React Renderer (Host CSS &amp; Theme)"]
  Zod --> React

  React -->|"Typed Events"| VM
  VM -->|"State Patches"| React
  VM <-->|"Zod I/O"| Actions["Host Actions"]
```

- **Bridge your React & CSS ecosystem directly.** Wrap any existing component (`Radix UI`, `shadcn/ui`, `Recharts`, `Mafs`, `KaTeX`, `Mermaid`, Tailwind, CSS variables) once with `defineComponent`. Streamed UI inherits your app’s theme, dark mode, and fonts natively.
- **Streaming rendering.** Markup renders incrementally as tokens arrive — including pre-declaration interactivity (`v => a.value = v`, `() => answer.value = "goes"`) that preserves user edits when `<script>` lands, and progressive `<item>` delivery for array props.
- **Safe JS sandbox & reactive component sync.** Full JavaScript computation and reactive `signal()` / `computed()` run inside an isolated QuickJS-WASM Web Worker, syncing sliders, toggles, readouts, and charts locally with zero extra LLM requests.
- **Scoped, type-safe host Actions.** Expose capabilities with Zod-validated `defineAction` — inputs and outputs are checked on the host side without leaking host internals.
- **Strict sandbox isolation.** Expressions and scripts never touch the main thread, DOM, or network, with memory, stack, CPU interrupt, and patch quotas. Static markup spawns zero Workers.

[![Host Actions and Sandbox isolation in Playground: live Zod-validated actions.price() log, followed by unregistered action rejection, invalid input rejection, and a 50ms interrupted infinite loop while the main-thread heartbeat keeps ticking.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sandbox-actions.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/shop)

**Host Actions & Sandbox isolation in action:** call a Zod-validated host action (`actions.price`) with live logs, then test unregistered calls, invalid inputs, and an infinite loop interrupted by QuickJS while the main thread stays responsive. [Try Shopping](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [Try Sandbox tests](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox).

---

## Quick Start

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

Paste this into `src/App.tsx` in a Vite React + TypeScript project and run `npm run dev` (no API key needed). It simulates a live token stream mixing **HTML, host CSS classes, custom React components, and reactive `signal()` / `computed()` state** — drag the slider while it is still streaming and watch both the HTML readout and custom bar update live:

```tsx
import { useEffect, useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

const Range = defineComponent({
  name: 'Range',
  description: 'Numeric slider',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    value: z.number(),
    onChange: event(z.number()),
  },
  component: ({ label, min, max, value, onChange }) => (
    <label className="row">
      <span>
        {label}: {value}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
    </label>
  ),
});

const Meter = defineComponent({
  name: 'Meter',
  description: 'Visual progress bar',
  props: { value: z.number(), max: z.number() },
  component: ({ value, max }) => (
    <div className="meter">
      <div
        className="meter-fill"
        style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
      />
    </div>
  ),
});

const components = [Range, Meter];

// Simulated streaming model output: HTML + CSS classes + React components + signals
const reply = `
<section class="card">
  <h3>Team Plan Estimator</h3>
  <p>Seats: <strong>{seats.value ?? 5}</strong> · Monthly total: <strong>\${total.value ?? 60}</strong></p>
  <Meter value={total.value ?? 60} max={240} />
  <Range label="Seats" min={1} max={20} value={seats.value ?? 5} onChange={v => seats.value = v} />
</section>
<script>
  const seats = signal(5)
  const total = computed(() => seats.value * 12)
</script>
`;

export default function App() {
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setCursor((n) => (n >= reply.length ? reply.length : n + 6));
    }, 35);
    return () => clearInterval(timer);
  }, []);

  return (
    <StreamRenderer content={reply.slice(0, cursor)} components={components} />
  );
}
```

### Connect to any LLM

Pass your registered `components` (and optional `actions`) to `generatePrompt` to build the system instruction, then pass the cumulative text your model streams directly to `<StreamRenderer />`:

```tsx
import { generatePrompt, StreamRenderer } from '@xiaoosi/intelligent-ui';

// 1. Send this system instruction to any LLM
export const systemPrompt = generatePrompt(components, actions);

// 2. Render the cumulative reply text as chunks arrive (change `key` when regenerating)
<StreamRenderer
  key={replyId}
  content={replyText}
  components={components}
  actions={actions}
/>;
```

---

## API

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

Exposes a typed host capability callable via `await actions.<name>(input)` inside `<script>`. Inputs and outputs are validated by Zod on the host side.

```ts
const quote = defineAction({
  name: 'quote',
  description: 'Look up a live seat quote',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }, { abortSignal }) => ({ total: seats * 12 }),
});
```

### `generatePrompt(components, actions?)`

Returns the system instruction describing registered components, Zod schemas, positional event arguments, progressive `<item>` syntax, and available actions. Makes no network requests.

### `<StreamRenderer />`

Incrementally parses and renders cumulative markup (works identically for live streams and complete strings).

| Prop              | Type                   | Description                                                                                     |
| ----------------- | ---------------------- | ----------------------------------------------------------------------------------------------- |
| `content`         | `string`               | Cumulative markup received so far.                                                              |
| `components`      | `Definition[]`         | Custom React components registered with `defineComponent` (safe HTML layout tags are built in). |
| `actions`         | `Action[]`             | Optional host actions exposed to `actions.*` inside the sandbox.                                |
| `onError`         | `(err: Error) => void` | Optional callback for compile, sandbox, or component render errors.                             |
| `actionTimeoutMs` | `number`               | Per-action timeout in milliseconds (default `15000`).                                           |
| `maxWorkers`      | `number`               | Optional cap on concurrent Workers across the SDK instance (unlimited by default).              |

### Model Markup & Script Cheat Sheet

- **State & derived values:** `const x = signal(2)` and `const y = computed(() => x.value * 3)` inside `<script>`, read via `.value`.
- **Pre-declaration interaction:** `{x.value ?? 2}`, `onChange={v => x.value = v}`, and `onClick={() => choice.value = "a"}` work before `<script>` arrives.
- **Host actions:** `try { const r = await actions.quote({ seats: x.value }) } catch { ... }` inside `async function`.
- **Streaming arrays:** `<Chart><rows><item label="Jan" value={12} /></rows></Chart>` delivers validated items incrementally as they arrive.

<details>
<summary><strong>Advanced: Sharing state across multiple Markdown blocks (<code>createScope</code>)</strong></summary>

Only needed when a single AI reply contains **multiple separate UI blocks separated by Markdown prose** that must share `signal()` state (or when you need strict end-of-stream completeness checks via `scope.finish()`):

```tsx
const scope = createScope({ components, actions, onError });
scope.update({ blockId: 'controls', content: block1Text, streaming: true });
scope.update({ blockId: 'chart', content: block2Text, streaming: true });
scope.finish(); // close all blocks when done
scope.dispose(); // terminate Worker on unmount

<StreamRenderer scope={scope} blockId="controls" />
<StreamRenderer scope={scope} blockId="chart" />
```

See the [SDK Guide](./docs/sdk.md) for scopes, `userId` action context, streaming data tags, and diagnostics.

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
