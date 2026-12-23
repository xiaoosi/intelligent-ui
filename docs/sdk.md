# Intelligent UI SDK Guide

[README](../README.md) · [中文文档](../README.zh-CN.md) · [Live Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Component Kit](../packages/kit/README.md)

Stream interactive React components inline inside AI replies — bridging your existing React & CSS ecosystem with a QuickJS-WASM reactive sandbox and Zod-validated host actions.

---

## Install

```sh
npm install @xiaoosi/intelligent-ui zod@^4
```

Optional curated component kit (`Slider`, `Choice`, `Toggle`, `Metric`, `Chart`, `Table`, `Surface3D`, plus `/formula` KaTeX and `/diagram` Mermaid):

```sh
npm install @xiaoosi/intelligent-ui-kit
```

**Requirements:** React `18.2+` or `19`, Zod `4`, and a modern browser with module Web Workers and WebAssembly. Your bundler must serve the emitted worker asset alongside the ESM entry (Vite, Webpack 5, Next.js, and Parcel handle `new URL('./worker.js', import.meta.url)` automatically).

---

## Core API

Most applications only need four primitives:

1. **`defineComponent` (+ `event`)** — wrap any React component with a Zod prop schema and typed event callbacks.
2. **`defineAction`** — expose scoped, Zod-validated host capabilities callable from model-generated `<script>` via `await actions.<name>(input)`.
3. **`generatePrompt(components, actions?)`** — generate structured system prompt sections from the exact same definitions.
4. **`<StreamRenderer />`** — render the growing reply string incrementally as real React inside your component tree.

### `<StreamRenderer />` (single block — default)

Pass the cumulative reply text directly as chunks arrive. Remount with a new React `key` when starting a new reply or regenerating:

```tsx
<StreamRenderer
  key={replyId}
  content={text}
  components={components}
  actions={actions}
  onError={(err) => console.warn(err.message)}
/>
```

| Prop                | Type                     | Description                                                              |
| ------------------- | ------------------------ | ------------------------------------------------------------------------ |
| `content`           | `string`                 | Cumulative streamed UI markup string.                                    |
| `components`        | `readonly Definition[]`  | Registered React components (optional; omit for safe HTML subset only).  |
| `actions`           | `readonly Action[]`      | Registered host actions callable via `await actions.<name>(input)`.      |
| `userId`            | `string`                 | Optional trusted caller ID forwarded to action handlers as `ctx.userId`. |
| `actionTimeoutMs`   | `number`                 | Per-action timeout in milliseconds (default `15000`).                    |
| `maxWorkers`        | `number`                 | Optional SDK-wide Worker concurrency limit (uncapped by default).        |
| `onError`           | `(error: Error) => void` | Callback for compile, schema, or sandbox runtime errors.                 |
| `scope` / `blockId` | `Scope` / `string`       | Advanced mode only: attach to an explicit `createScope` (see below).     |

---

## Prompt Generation (`generatePrompt`)

Pass the same `components` and `actions` arrays to `generatePrompt(components, actions?)`. It makes no network calls and returns a structured `GeneratedPrompt` object:

| Field        | Description                                                                         |
| ------------ | ----------------------------------------------------------------------------------- |
| `text`       | Full assembled prompt ready to pass as system instructions (`String(p)` alias).     |
| `markup`     | Output format, allowed HTML layout tags, attributes, and inline object style rules. |
| `arrays`     | Streaming `<item>` rules (empty string when no component declares an array prop).   |
| `reactivity` | `signal()`, `computed()`, `<script>`, pre-declaration setters, and action rules.    |
| `example`    | Minimal streaming-first example (UI before `<script>`).                             |
| `components` | Registered components NDJSON catalog with Zod-derived JSON Schemas.                 |
| `actions`    | Registered host actions NDJSON catalog (empty string when no actions are passed).   |

### Customizing with your own styling or design system

Because every section is exposed individually, you can append your own CSS / Tailwind rules (or `tailwindPrompt` from `@xiaoosi/intelligent-ui-kit`) without forking the SDK:

```ts
import { generatePrompt } from '@xiaoosi/intelligent-ui';
import { coreComponents, tailwindPrompt } from '@xiaoosi/intelligent-ui-kit';

const p = generatePrompt(coreComponents, actions);
export const systemPrompt = [
  p.markup,
  tailwindPrompt,
  p.arrays,
  p.reactivity,
  p.example,
  p.components,
  p.actions,
]
  .filter(Boolean)
  .join('\n\n');
```

> **Template engine safety:** `generatePrompt()` never emits `{{ ... }}` sequences, so the output is safe to embed directly inside Mustache, Handlebars, Jinja2, LangChain, Dify, or DeepSeek Harness prompt templates.

---

## Streaming & Pre-declaration Interactivity

- **Main thread vs. Worker:** Allowed HTML tags and registered React components render directly on the main thread inside your React tree (inheriting your CSS variables, Tailwind classes, and dark mode). Dynamic expressions, event handlers, and `<script>` run inside QuickJS-WASM in a dedicated Web Worker. Static markup spawns zero Workers.
- **Pre-`<script>` interaction:** Put UI markup before `<script>`. When a control uses a literal fallback (`value={rate.value ?? 8}`) and a direct setter (`onChange={v => rate.value = v}` or `onClick={() => choice.value = "a"}`), it becomes interactive immediately while streaming — and user edits are preserved when `const rate = signal(8)` arrives later.
- **Ordering rules inside `<script>`:** Top-level `const` declarations and named functions only; declare every dependency before use (including inside functions).

### Streaming data tags (`<item>`)

Any registered prop can be passed once either as an attribute or as a direct child tag. For array props (such as chart points, table rows, or menu items), child tags with `<item>` let entries render incrementally as tokens stream in:

```jsx
<Chart title="Monthly" type="bar">
  <points>
    <item x="Jan" y={100} />
    <item>
      <x>Feb</x>
      <y>120.5</y>
    </item>
    <item x="Mar" y={forecast.value ?? 150} />
  </points>
</Chart>
```

- Plain string fields grow as text arrives; numeric and boolean fields publish once closed.
- Arrays expose a contiguous prefix of valid items; a malformed item stops publication at the first invalid index and reports an error while keeping the valid prefix rendered.
- Expressions like `points={rows.value.map(normalize)}` evaluate as a whole; use `<item>` tags for progressive delivery of literal or streamed data.
- Prefer ordinary Zod objects, primitives, and arrays with `.default([])` for streaming props (custom `.transform()` schemas are not part of the streaming contract).

---

## Host Actions (`defineAction`)

Expose controlled host capabilities on demand using `defineAction`:

```ts
import { defineAction } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';

const readQuote = defineAction({
  name: 'readQuote',
  description: 'Fetch a live price quote for a quantity',
  input: z.strictObject({ quantity: z.number().int().min(1).max(50) }),
  output: z.strictObject({ total: z.number() }),
  handler: ({ quantity }, { abortSignal, userId }) =>
    pricing.quote(quantity, { userId, signal: abortSignal }),
});
```

Inside `<script>`, model-generated code calls `await actions.readQuote({ quantity: 5 })` inside an `async` function (wrapped in `try / catch`).

- **Bidirectional validation:** Both input and output are validated with Zod on the host side before/after running `handler`.
- **Fixed error codes:** Unregistered action names (`ACTION_NOT_REGISTERED`), invalid inputs (`INVALID_INPUT`), invalid outputs (`INVALID_OUTPUT`), concurrency exhaustion (`ACTION_BUSY`), timeouts (`ACTION_TIMEOUT`), and handler errors (`ACTION_FAILED`) reject cleanly without leaking internal host stack traces.
- **Lifecycle & cancellation:** Unmounting `<StreamRenderer>` or disposing a scope aborts in-flight `abortSignal`s and ignores late results. For concurrent requests within a live scope, track a request counter in `<script>` for latest-wins updates (see [demo/actions.tsx](../demo/actions.tsx)).
- **Security boundary:** Registered actions can be called by model-generated scripts without a user click. Always enforce authentication, authorization (via trusted host `ctx.userId`, never from model input), rate limiting, idempotency, and user confirmation for sensitive mutations inside your host handler.

---

## Multi-block Shared State (`createScope`)

Only reach for `createScope` when a single AI reply contains **multiple separate UI blocks** (for example, separated by Markdown prose) that must share `signal()` state, or when you need explicit end-of-stream completeness checks via `scope.finish()`:

```tsx
const scope = createScope({ components, actions, onError });

// Feed snapshots per block as the reply streams:
scope.update({ blockId: 'controls', content: block1Text, streaming: true });
scope.update({ blockId: 'chart', content: block2Text, streaming: true });

// Close all blocks when the model finishes:
scope.finish();

// Render each block anywhere in your Markdown output:
<StreamRenderer scope={scope} blockId="controls" />
<StreamRenderer scope={scope} blockId="chart" />

// Terminate the Worker when the message unmounts:
scope.dispose();
```

See [demo/main.tsx](../demo/main.tsx) (`pnpm dev:demo`, plus `?chart` and `?actions`) for complete working demos.

---

## Limits and Diagnostics

Component render exceptions are isolated by React error boundaries. Fatal syntax or QuickJS VM failures halt only the affected scope, retain already-rendered markup, and disable its event channel while other scopes continue running. CSS styling is host policy (not isolated by the SDK).

| Resource                 | Default Limit                                           |
| ------------------------ | ------------------------------------------------------- |
| Source size per scope    | 128 KiB                                                 |
| Blocks per scope         | 64                                                      |
| Nodes / depth per block  | 2,000 nodes · depth 64                                  |
| QuickJS VM memory        | 16 MiB heap · 512 KiB stack                             |
| QuickJS CPU & microtasks | 50 ms interrupt per turn · 128 pending jobs per command |
| Outgoing state patch     | 64 KiB per patch                                        |
| Host actions per scope   | 8 concurrent · 256 total calls · 15,000 ms timeout      |
| Worker concurrency       | Uncapped by default (configurable via `maxWorkers`)     |

Dispose scopes when their views unmount (`<StreamRenderer content={...} />` does this automatically).

---

## Model Evaluation & Benchmarks

Contributors can run the built-in evaluation harness and micro-benchmark from the repository root:

```sh
pnpm build
pnpm eval:smoke                     # Verify all 30 reference fixtures offline in Chromium
node eval/bench.mjs                 # Measure incremental append & sibling render counts
```

To benchmark a live OpenAI-compatible model endpoint, set `MODEL_BASE_URL`, `MODEL_NAME`, and `MODEL_API_KEY` (in the shell or a gitignored `.env` file) and run:

```sh
pnpm eval:generate test-results/run1
pnpm eval:score test-results/run1
```

Optional environment variables: `TASK_IDS=slider-0,table-1` (subset of tasks) and `MAX_TOKENS=2048` (override the default `8192` cap). Scoring replays recorded chunk timings in Chromium with external requests blocked and writes `report.json`.
