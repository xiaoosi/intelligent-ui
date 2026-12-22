# Intelligent UI

**English** · [简体中文](https://github.com/xiaoosi/intelligent-ui/blob/main/README.zh-CN.md)

**Let users interact with a React UI before the AI finishes its reply.**

[Try the sine wave](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [All examples](https://xiaoosi.github.io/intelligent-ui/#examples) · [SDK guide](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md) · [npm](https://www.npmjs.com/package/@xiaoosi/intelligent-ui)

[![The amplitude slider moves from 1.5 to 2.6 before the other controls arrive. The sine wave keeps its new height as frequency and phase change.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

> In this replay, the user sets **Amplitude** to 2.6 before the model declares `signal(1.5)`. The curve keeps its new height as the remaining controls arrive. [Try it at 0.5× speed](https://xiaoosi.github.io/intelligent-ui/#playground/waves).

## What the model writes

Your app supplies React components. The model places them between ordinary HTML paragraphs and connects them with signals. Here's a simplified version of the reply above.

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

1. **First paint.** The literal defaults after `??` let the chart draw before the signals exist.
2. **Early input.** The direct setter `v => a.value = v` can write to `a` as soon as the slider is active. The chart reads that same value.
3. **Script arrival.** The signal initializer preserves the earlier input. Named callbacks become available once their script runs.

## Wire it into React

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

Use React 18.2 or 19 with a bundler that supports module Workers and WebAssembly. Pass the **full text received so far** on each update. Keep the same renderer mounted for one reply and give each new reply a fresh key.

```tsx
import { StreamRenderer, type Definition } from '@xiaoosi/intelligent-ui';

type ReplyProps = {
  text: string;
  done: boolean;
  components: Definition[];
};

export function Reply({ text, done, components }: ReplyProps) {
  return (
    <StreamRenderer content={text} streaming={!done} components={components} />
  );
}
```

<details>
<summary><strong>Run the sine wave locally</strong> · complete React example with SVG and native sliders</summary>

In a Vite React + TypeScript project, save the model reply above as `src/wave.txt`. Replace `src/App.tsx` with the code below and run `npm run dev`. The example replays the text locally. No model key is needed.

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

The [website version](https://github.com/xiaoosi/intelligent-ui/blob/main/apps/website/src/Wave.tsx) uses Mafs and KaTeX. It adds unit labels and a two-column layout to the example above.

</details>

## From a replay to a model

Call `generatePrompt(components)` with the same registry you pass to React. It describes the available tags, prop schemas and event arguments. Include it in your model instructions, then append each text delta to the current reply.

The markup supports HTML, registered tags and JavaScript expressions. You can use `.map()` to compute data props. Returning JSX from a callback is unsupported.

| What you want to build                          | Try it                                                                                  | How it works                                                                             |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A chart that grows with each row                | [Monthly revenue](https://xiaoosi.github.io/intelligent-ui/#playground/sales)           | Nested `<item>` tags deliver a growing array of valid rows.                              |
| A diagram that appears one connection at a time | [Payment flow](https://xiaoosi.github.io/intelligent-ui/#playground/system)             | A registered React component redraws Mermaid as lines arrive.                            |
| A form that requests a quote                    | [Shopping quote](https://xiaoosi.github.io/intelligent-ui/#playground/shop)             | `defineAction` gives a scope an explicit capability. This example uses simulated prices. |
| Markdown with interactive blocks                | [DeepSeek Harness plugin](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh) | The Markdown host passes each `intelligent-ui` fence to the renderer.                    |

## Runtime boundaries

React renders the UI in your app. Expressions, callbacks and scripts run in QuickJS in a dedicated Worker. A shared `createScope()` lets multiple blocks in one reply use the same signals. Dispose it when the reply unmounts.

**Alpha for controlled inputs.** CSS is not isolated. Registered actions can run without a user gesture. Enforce permissions and confirmation in your host. Read the [SDK guide](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md) for streaming rules, resource limits and examples.

## Work on this repo

With Node 22+ and pnpm, run `pnpm install --frozen-lockfile`. Use `pnpm dev` for the playground, `pnpm dev:demo` for the SDK examples and `pnpm check` for builds, type checks and unit tests.
