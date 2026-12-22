# Intelligent UI

**English** · [简体中文](https://github.com/xiaoosi/intelligent-ui/blob/main/README.zh-CN.md)

**Stream interactive React UI inside an AI reply.** Mix HTML with your own components. Readers can pick an itinerary, answer a question or change a parameter while the rest of the reply arrives.

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [Quick start](#quick-start) · [API](#api) · [SDK guide](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md) · [DeepSeek Harness](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)

[![The amplitude slider moves from 1.5 to 2.6 before the other controls arrive. The sine wave keeps its new height as frequency and phase change.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**Watch the first slider.** Amplitude changes from 1.5 to 2.6 while the stream is paused. When the model later writes `const a = signal(1.5)`, the wave keeps the user’s 2.6. [Replay the example at 0.5×](https://xiaoosi.github.io/intelligent-ui/#playground/waves).

**Try another reply** [Take a quiz](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) · [Compare laptops](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [Plan a trip](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [Explore compounding](https://xiaoosi.github.io/intelligent-ui/#playground/compound)

Register your React components with `defineComponent`, give the model their contract with `generatePrompt` and pass the growing UI text to `StreamRenderer`. Your app owns the React implementations and any Markdown parsing. The model supplies tags and interaction logic.

## Why Intelligent UI?

- **One reply, one stream.** Mix HTML explanations, React charts and controls in the order readers need them. The renderer parses the appended text and updates mounted components.
- **Useful before completion.** Draw with literal defaults, accept direct signal writes before declaration, and grow chart data one validated `<item>` at a time.
- **Your components define the vocabulary.** Register existing React components once. The same Zod schemas validate props and events and generate instructions for the model.
- **Local interactions.** Signals and computed values update the UI without another model request. Blocks in one scope can share state.
- **Explicit host access.** Expressions and scripts run in QuickJS in a Worker. Expose specific capabilities such as a quote lookup through typed actions.

## Quick start

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

In a Vite React + TypeScript project, replace `src/App.tsx` with this two-chunk replay. Run `npm run dev`, move the slider to **4**, then click **Finish reply**. The new paragraph should read **Peak to peak: 8**. No API key is needed.

```tsx
import { useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

const Range = defineComponent({
  name: 'Range',
  props: { value: z.number(), onChange: event(z.number()) },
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
const first = `<p>Amplitude: {a.value ?? 2}</p>
<Range value={a.value ?? 2} onChange={v => a.value = v} />`;
const last = `<script>
  const a = signal(2)
  const height = computed(() => 2 * a.value)
</script>
<p>Peak to peak: {height.value}</p>`;

export default function App() {
  const [done, setDone] = useState(false);
  return (
    <>
      <StreamRenderer
        components={components}
        content={done ? first + last : first}
        streaming={!done}
      />
      <button disabled={done} onClick={() => setDone(true)}>
        Finish reply
      </button>
    </>
  );
}
```

`first` and `last` are model output. Everything else is host React code. The input passes a number across the boundary, so the model never handles a DOM event. Only a direct setter such as `v => a.value = v` works before declaration. Named callbacks wait for their script.

### Connect a model

Use the same component registry for the prompt and the renderer. Give `instructions` to your model and supply its text deltas to `readReply`. The SDK is independent of your provider and transport.

```ts
import { generatePrompt } from '@xiaoosi/intelligent-ui';

export const instructions = generatePrompt(components);

export async function readReply(
  deltas: AsyncIterable<string>,
  render: (text: string, done: boolean) => void,
) {
  let text = '';
  for await (const delta of deltas) {
    text += delta;
    render(text, false);
  }
  render(text, true);
}
```

Pass each snapshot to `<StreamRenderer key={replyId} content={text} streaming={!done} components={components} />`. Keep `replyId` stable while appending. Change it when replacing the response.

## API

### React and model instructions

| API                                                         | Inputs and behavior                                                                                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `defineComponent({ name, description?, props, component })` | Returns a `Definition`. Use a capitalized tag name. `props` maps each field to a Zod schema or an event. React receives schema-validated props.                                      |
| `event(...schemas)`                                         | Declares positional callback arguments. `event(z.number())` accepts one number. `event()` accepts none. A callback is `undefined` until ready, so disable the control while waiting. |
| `generatePrompt(components, actions?)`                      | Returns model instructions for the registered tags, data shapes, event arguments and actions. It makes no network request.                                                           |
| `<StreamRenderer content={text} streaming={!done} />`       | Single block. `content` is the **cumulative string**. Set `streaming` to `true` until the last snapshot. It defaults to `false`. `components` and `onError(error)` are optional.     |
| `<StreamRenderer scope={scope} blockId="price" />`          | Scoped mode. Read one block from an existing scope. Feed snapshots through `scope.update` instead of passing `content`.                                                              |

### Stream data into a component

For a registered chart with `rows: z.array(z.object({ label: z.string(), value: z.number() })).default([])`, use the prop name as a child tag.

```jsx
<Chart>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Chart>
```

The chart can render January while February is still arriving. Only consecutive valid items are published. Use `rows={data.value.map(normalize)}` when you already have all the data and want one computed array.

### Shared state and host actions

| API                                                                      | When to use it                                                                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `createScope({ components, actions, onError, userId, actionTimeoutMs })` | Create one scope per reply. All options are optional. Blocks in the same scope share declarations. Action timeout defaults to 15 seconds.  |
| `scope.update({ blockId, content, streaming })`                          | Append a snapshot to a stable block ID. Set `streaming: false` to close that block. Replacing earlier text requires a fresh scope.         |
| `scope.finish()`                                                         | Close all open blocks when the response ends. Interactions keep working.                                                                   |
| `scope.dispose()`                                                        | Stop the Worker and abort pending action requests when the view unmounts.                                                                  |
| `defineAction({ name, input, output, handler })`                         | Register the returned action on a scope. `handler(input, { abortSignal, userId })` runs in the host. Zod validates requests and responses. |

**Inside the markup**, use `signal(initial)` for writable state, `computed(() => …)` for derived values and `.value` to read them. UI bindings can precede declarations. Inside scripts, declare dependencies before use.

<details>
<summary><strong>Example: a slider in one block drives a quote in another</strong></summary>

Append this to the quick start’s `App.tsx`. The sample action calculates a local quote at $12 per seat. Mount a renderer for each block and dispose the scope when the reply unmounts.

```tsx
import { useEffect } from 'react';
import { createScope, defineAction } from '@xiaoosi/intelligent-ui';

const quote = defineAction({
  name: 'quote',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }) => ({ total: seats * 12 }),
});

export function startReply() {
  const actions = [quote];
  const scope = createScope({ components, actions, onError: console.error });

  scope.update({
    blockId: 'controls',
    content:
      '<Range value={seats.value ?? 2} onChange={v => seats.value = v} />',
    streaming: false,
  });
  scope.update({
    blockId: 'price',
    content: `<p>Seats: {seats.value ?? 2}</p>
      <button onClick={refresh}>Get quote</button>
      <p>{result.value ?? ""}</p>
      <script>
        const seats = signal(2)
        const result = signal("")
        async function refresh() {
          const count = seats.value
          try {
            const q = await actions.quote({ seats: count })
            result.value = count + " seats: $" + q.total
          } catch { result.value = "Quote unavailable" }
        }
      </script>`,
    streaming: false,
  });
  scope.finish();
  return { scope };
}

export function QuoteReply() {
  const [reply, setReply] = useState<ReturnType<typeof startReply>>();
  useEffect(() => {
    const current = startReply();
    setReply(current);
    return () => current.scope.dispose();
  }, []);
  if (!reply) return null;
  return (
    <>
      <StreamRenderer scope={reply.scope} blockId="controls" />
      <StreamRenderer scope={reply.scope} blockId="price" />
    </>
  );
}
```

Render `<QuoteReply />` in place of `<App />` to try it. `refresh` runs in QuickJS. The host validates the input before calling your handler. With a live model, pass the same actions to `generatePrompt(components, actions)` and `createScope({ components, actions })`.

</details>

## Examples

[Monthly sales](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [Mermaid payment flow](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [Investment projection](https://xiaoosi.github.io/intelligent-ui/#playground/invest) · [Travel budget](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [Simulated quote](https://xiaoosi.github.io/intelligent-ui/#playground/shop)

<details>
<summary><strong>Rebuild the sine wave from the demo</strong> · model output and complete React app</summary>

Save this response as `src/wave.txt`. HTML paragraphs, custom tags and the trailing script arrive in a single stream.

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

Replace `src/App.tsx` with this standalone implementation. It uses SVG and native inputs. The [website](https://github.com/xiaoosi/intelligent-ui/blob/main/apps/website/src/Wave.tsx) uses Mafs and KaTeX.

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

## DeepSeek Harness

[The quiz](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) uses HTML, buttons and a signal. [The calculator](https://xiaoosi.github.io/intelligent-ui/#playground/compound) combines `LineChart` and `Range`. Both use the plugin’s components and instructions. Open **Prompt** to inspect them. Other website examples use a separate catalog. Use the React SDK above to register your own components.

[npm package](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui) · Tested with DeepSeek Harness Web `0.3.0-rc.4`.

For [DSH Web](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh), install the plugin and restart the Web host. Use the Standard preset. The plugin renders `intelligent-ui` fences between Markdown paragraphs. Each fence gets an independent scope.

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
```

## Runtime and limits

React 18.2 or 19, module Workers and WebAssembly are required. React renders on the main thread. Model code runs in QuickJS. The syntax supports a limited HTML vocabulary, registered components and JavaScript expressions. `.map()` can compute props, but JSX inside a callback is unsupported.

**Alpha for controlled inputs.** The SDK does not isolate CSS. Registered actions may run without a click. Enforce authorization and confirmation in your host. See [limits and diagnostics](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md#limits-and-diagnostics).

## Development

With Node 22+ and pnpm, run `pnpm install --frozen-lockfile`. Use `pnpm dev` for the playground, `pnpm dev:demo` for SDK examples and `pnpm check` for formatting, builds, type checks and unit tests.
