# <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/icon-dark.svg" /><img src="https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/icon.svg" width="32" height="32" alt="Intelligent UI icon" /></picture> Intelligent UI

**English** · [简体中文](./README.zh-CN.md)

**Stream interactive React UI inline inside AI replies.** Minimal API, fully extensible — plug in any UI design system to define the exact boundary of what models can generate, with streaming rendering, sandboxed reactive state, and scoped host actions.

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[Live Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Quick Start](#quick-start) · [API](#api) · [SDK Guide](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![Sine wave streaming demo: left pane streams markup before <script> arrives; right pane renders bridged Mafs, KaTeX and Radix Slider. Amplitude drags from 1.5 to 2.6 mid-stream and survives const a = signal(1.5), followed by smooth Frequency and Phase adjustments.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**Math & science (`Mafs` + `KaTeX` + `Radix Slider`):** Drag Amplitude from `1.5` to `2.6` mid-stream while `<script>` is still pending — your edit survives `const a = signal(1.5)`, then adjust Frequency and Phase locally with zero extra LLM calls. [Try Sine wave live](https://xiaoosi.github.io/intelligent-ui/#playground/waves).

[![Order checkout streaming demo: menu <item> rows stream in one by one; clicking + on Flat White works before <script> arrives and survives signal() execution; switching to Delivery and adding items unlocks free delivery; clicking Place order invokes Zod-validated actions.placeOrder and renders a confirmed receipt.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/order-checkout.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/order)

**Business workflow (`Order checkout` + `actions.placeOrder`):** Menu `<item>` rows stream in progressively, `+ / −` steppers work before `<script>` arrives, QuickJS `computed()` tracks the `$25` free-delivery threshold locally, and clicking **Place order** invokes a Zod-validated host Action returning a confirmed order receipt. [Try Order checkout live](https://xiaoosi.github.io/intelligent-ui/#playground/order).

**Explore live examples** · [Sine wave (`Mafs` + `KaTeX`)](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Order checkout (`Cart` + `Host Action`)](https://xiaoosi.github.io/intelligent-ui/#playground/order) · [Spring lab (`Physics` + `CSS`)](https://xiaoosi.github.io/intelligent-ui/#playground/motion) · [Theme studio (`CSS Vars` + `WCAG`)](https://xiaoosi.github.io/intelligent-ui/#playground/theme) · [Seat picker (`Host Action`)](https://xiaoosi.github.io/intelligent-ui/#playground/seats) · [Revenue (`Recharts`)](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [Payment flow (`Mermaid`)](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [Sandbox isolation](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox)

---

## Why Intelligent UI?

Existing generative UI approaches come with structural trade-offs: **HTML / `<iframe>` artifacts** output standalone HTML documents — they cannot reuse your React component library or CSS ecosystem, nor stream your host React components directly; **static JSON UI** reuses host components, but lacks local scripts and reactive state for rich client-side interactions.

Intelligent UI is built specifically for **inline interactive blocks inside AI chat streams**:

| Capability                            | HTML / `<iframe>` Artifacts                                        | Static JSON UI                                      | **Intelligent UI**                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **React & CSS ecosystem**             | Isolated document; cannot reuse host React components or CSS theme | Reuses host components, no local script logic       | **Native support for your React component & CSS ecosystem**                                                  |
| **Streaming rendering**               | Streams plain HTML only; cannot stream host React components       | Progressive display, no local pre-declaration state | **Incremental rendering with pre-declaration interactivity (edits survive `<script>`) & `<item>` streaming** |
| **Component-to-component sync**       | Ad-hoc DOM scripts inside the frame                                | Re-prompt LLM or hardcode host glue                 | **Safe JS sandbox with full JS computation & reactive `signal()` / `computed()` — zero extra LLM calls**     |
| **Controlled host capabilities**      | Fragile `postMessage` plumbing                                     | Fixed static callbacks                              | **Zod-validated `defineAction`**                                                                             |
| **Minimal API & extensible boundary** | Unconstrained; hard to enforce design system rules                 | Rigid fixed schema specs                            | **Minimal API; plug in any UI design system to define the exact component & capability boundary**            |
| **Sandboxed model logic**             | Browser iframe boundary                                            | No script runtime                                   | **Dedicated QuickJS-WASM Web Worker with strict quotas**                                                     |

---

## Architecture

```mermaid
flowchart LR
  Stream["Streamed Markup"] --> Compiler["Incremental Compiler"]

  Compiler -->|HTML Tags| HTML["HTML Allowlist"]
  Compiler -->|Components| Zod["Zod Props &amp; Items"]
  Compiler -->|Scripts &amp; Bindings| VM["QuickJS Worker"]

  HTML --> React["React Renderer"]
  Zod --> React

  React -->|Events| VM
  VM -->|Patches| React
  VM <-->|Zod I/O| Actions["Host Actions"]
```

- **Minimal API, fully extensible across any UI design system.** Plug in any component library (`shadcn/ui`, `Radix UI`, `Ant Design`, `MUI`, `Recharts`, `Mafs`, `Mermaid`, Tailwind, or your internal design system) with `defineComponent`. Your registered components and Zod schemas define the exact boundary of what models can generate, inheriting your host theme and dark mode natively.
- **Streaming rendering.** Markup renders incrementally as tokens arrive — including pre-declaration interactivity (`v => a.value = v`, `() => answer.value = "goes"`) that preserves user edits when `<script>` lands, and progressive `<item>` delivery for array props.
- **Safe JS sandbox & reactive component sync.** Full JavaScript computation and reactive `signal()` / `computed()` run inside an isolated QuickJS-WASM Web Worker, enabling real-time local state sync across any registered components without extra LLM requests.
- **Scoped, type-safe host Actions.** Expose controlled host capabilities on demand through Zod-validated `defineAction`.
- **Strict sandbox isolation.** Model-generated scripts never touch the main thread, DOM, or network, with memory, stack, CPU interrupt, and patch quotas. Static markup spawns zero Workers.

---

## Quick Start

```sh
npm install @xiaoosi/intelligent-ui zod@^4
```

```tsx
import { useEffect, useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

// Register React components that the model is allowed to output
const Range = defineComponent({
  name: 'Range',
  description: 'Numeric slider',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    value: z.number(),
    onChange: event(z.number()), // Positional callback arg validated by Zod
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

// Example model output: HTML + host CSS classes + custom React components + signals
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
  // Simulate streaming token output from an LLM
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setCursor((n) => (n >= reply.length ? reply.length : n + 6));
    }, 35);
    return () => clearInterval(timer);
  }, []);

  // Pass the cumulative streamed string directly to StreamRenderer
  return (
    <StreamRenderer content={reply.slice(0, cursor)} components={components} />
  );
}
```

### Connect to any LLM

Pass your registered `components` (and optional `actions`) to `generatePrompt` to build the system instruction, then pass the cumulative text your model streams directly to `<StreamRenderer />`:

```tsx
import { generatePrompt, StreamRenderer } from '@xiaoosi/intelligent-ui';

// 1. Generate the system instruction (use `.text` directly, or recompose sections)
const prompt = generatePrompt(components, actions);
export const systemPrompt = prompt.text;
/*
Actual output of generatePrompt([Range, Meter]).text:

## Output Format & Markup
- Return only streaming UI markup: no Markdown fences, comments, imports, fragments (<>), or document wrapper. Close every tag.
- Use only registered components and these built-in HTML layout tags: div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button.
- Native HTML attributes: class, className, object style (e.g. style={ { color: "red" } }; no CSS strings or <style> tags), title, role, aria-label, disabled. Native <button> supports onClick.
- Props: quoted strings, boolean shorthand (e.g. disabled), and {JS expressions} for numbers or dynamic values (e.g. min={-180}). Only JavaScript goes inside braces; never return JSX from callbacks such as .map(). Pass each prop once (as an attribute or a child tag).

## Reactivity & <script>
- Output UI before <script> so controls render and accept input as soon as they arrive.
- Inside <script>, use only top-level const declarations and named synchronous functions.
- Built-ins: signal, computed, Math, Number, Boolean, String, Array, Object, JSON, Date, RegExp, Map, Set, Promise, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent. No browser DOM, network, timers, modules, or React hooks.
- Read signals and computed values via .value. Scripts share one scope; declare every dependency BEFORE use (even inside functions) and never redeclare.
- Pre-declaration interaction: UI may reference signals before <script> arrives using literal defaults ({x.value ?? 2}) and direct setters (onChange={v => x.value = v} or onClick={() => choice.value = "a"}); user edits are preserved when signal(...) arrives. Named callbacks activate after <script> executes.
- Event schemas below describe positional callback arguments, not DOM events.

## Example
<p>Total: {total.value ?? 6}</p>
<button onClick={() => x.value = 10}>Set 10</button>
<script>
  const x = signal(2)
  const total = computed(() => x.value * 3)
</script>

## Registered Components (one JSON object per line)
{"name":"Range","description":"Numeric slider","props":{"type":"object","properties":{"label":{"type":"string"},"min":{"type":"number"},"max":{"type":"number"},"value":{"type":"number"}},"required":["label","min","max","value"],"additionalProperties":false},"events":{"onChange":[{"type":"number"}]}}
{"name":"Meter","description":"Visual progress bar","props":{"type":"object","properties":{"value":{"type":"number"},"max":{"type":"number"}},"required":["value","max"],"additionalProperties":false},"events":{}}
*/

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

Returns a structured `GeneratedPrompt` object so you can either send `.text` directly or recompose individual sections (`markup`, `arrays`, `reactivity`, `example`, `components`, `actions`) with your own styling or design-system instructions. Makes no network requests.

```ts
const p = generatePrompt(components, actions);

// Use as-is:
const full = p.text;

// Or customize with your own styling / design-system instructions:
const custom = [
  p.markup,
  'Use Tailwind utility classes (e.g. rounded-xl border p-4).',
  p.arrays,
  p.reactivity,
  p.example,
  p.components,
  p.actions,
]
  .filter(Boolean)
  .join('\n\n');
```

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

## Optional Component Kit (`@xiaoosi/intelligent-ui-kit`)

Want curated conversational components out of the box without wrapping your own? Use the optional [component kit](./packages/kit) (`Slider`, `Choice`, `Toggle`, `Metric`, `Chart`, `Table`, `Surface3D`, plus optional `/formula` KaTeX and `/diagram` Mermaid subpaths) with automatic Tailwind / shadcn CSS variable compatibility and a `tailwindPrompt` helper:

```tsx
import '@xiaoosi/intelligent-ui-kit/styles.css';
import { coreComponents, tailwindPrompt } from '@xiaoosi/intelligent-ui-kit';
import { Formula } from '@xiaoosi/intelligent-ui-kit/formula';
import { Diagram } from '@xiaoosi/intelligent-ui-kit/diagram';
```

---

## DeepSeek Harness Plugin

Want inline interactive blocks in [DeepSeek Harness](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui) out of the box? Install the [DSH plugin](./apps/dsh) to render `intelligent-ui` fenced code blocks between Markdown paragraphs:

```sh
dsh plugin add @xiaoosi/dsh-intelligent-ui
```

---

## Security & Requirements

- **Sandboxed execution:** Model-generated scripts run inside a QuickJS-WASM VM in a dedicated Web Worker with no DOM or network access, bounded by memory, stack, and CPU quotas (see [Limits & Diagnostics](./docs/sdk.md#limits-and-diagnostics)).
- **Host boundary:** CSS styling and authorization stay with your app. Registered actions can be invoked by model-generated scripts directly — enforce permissions, rate limits, and confirmation inside your handlers.
- **Requirements:** React 18.2 or 19 and a modern browser with module Web Workers and WebAssembly.

## Development

Requires Node.js 22+ and pnpm:

```sh
pnpm install --frozen-lockfile
pnpm dev       # Website & Playground
pnpm dev:demo  # SDK examples
pnpm check     # Format, build, typecheck & unit tests
```
