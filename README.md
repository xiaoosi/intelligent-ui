# Intelligent UI

**Let people interact with a React UI while the model is still writing it.**

[Live examples](https://xiaoosi.github.io/intelligent-ui/#examples) · [Playground](https://xiaoosi.github.io/intelligent-ui/#playground/invest) · [SDK guide](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md) · [DeepSeek Harness plugin](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)

[![Changing the monthly deposit updates the projection while the reply streams.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/intelligent-ui.gif)](https://xiaoosi.github.io/intelligent-ui/#examples)

## Quick start

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

Pass the full response so far on each update. Set `streaming` to `false` when the response ends.

```tsx
import { StreamRenderer } from '@xiaoosi/intelligent-ui';

export function Reply({ text, done }: { text: string; done: boolean }) {
  return <StreamRenderer content={text} streaming={!done} />;
}
```

The model can mix HTML, reactive values and controls in one reply.

```jsx
<p>How many seats do you need?</p>
<button onClick={add}>Add a seat</button>
<p>Seats: {seats.value ?? 1}</p>
<script>
  const seats = signal(1)
  function add() { seats.value++ }
</script>
```

The count appears before the script arrives. The button activates when `add` is defined. Registered React controls can accept input even earlier with a direct setter like `onChange={v => seats.value = v}`.

**Alpha** · Requires React 18.2 or 19, WebAssembly and module Workers. Scripts run in QuickJS. CSS is not isolated. Use controlled inputs and grant host actions explicitly.

## Run locally

With Node 22+ and pnpm, run `pnpm install --frozen-lockfile` then `pnpm dev` for the playground. Run `pnpm dev:demo` for the SDK examples.
