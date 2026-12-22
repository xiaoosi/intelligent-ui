# Intelligent UI

**Let people interact with an AI reply while it streams.**

[Try six examples](https://xiaoosi.github.io/intelligent-ui/#examples) · [Edit in Playground](https://xiaoosi.github.io/intelligent-ui/#playground/invest) · [React SDK](packages/intelligent-ui) · [Original StreamTag UI](STREAMTAG.md)

Drag the monthly investment slider before the last line arrives. The chart updates immediately, and the incoming signal declaration preserves your choice.

[![A savings projection and a slider arrive in one response. Changing the deposit updates the chart before the stream finishes.](docs/media/intelligent-ui.gif)](https://xiaoosi.github.io/intelligent-ui/#examples)

## Try it in React

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

```tsx
import { StreamRenderer } from '@xiaoosi/intelligent-ui';

const reply = `<p>How many seats do you need?</p>
<button onClick={add}>Add a seat</button>
<p>Seats: {seats.value ?? 1}</p>
<script>
  const seats = signal(1)
  function add() { seats.value++ }
</script>`;

export function Example() {
  return <StreamRenderer content={reply} />;
}
```

For a live response, pass the accumulated source as `content` and set `streaming={!done}`. Mount a fresh renderer for each reply. A named handler like `add` becomes active when its script arrives. A registered slider with `onChange={v => seats.value = v}` can accept changes earlier.

- **Mix prose and interactive components.** Register React components with Zod schemas. Use HTML between them and keep your own design system.
- **Stream real data.** A chart can grow as each `<item>` completes. Use a regular JS expression for an array computed all at once.
- **Keep state local.** Signals and callbacks run in QuickJS in a Worker. Register host actions explicitly.

The [website](apps/website) replays local examples with simulated data. No API key is required. Try the sine wave, regional sales, payment diagram, travel budget and shopping quote.

**Alpha for controlled inputs.** The renderer accepts a limited UI syntax. CSS is not isolated. Review model output and host capabilities before deploying. See [runtime boundaries and streaming rules](packages/intelligent-ui).

## Run locally

Use Node 22+ and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm --filter @intelligent-ui/website dev
```

[Contributing](CONTRIBUTING.md) · [MIT license](LICENSE) · [StreamTag UI docs](STREAMTAG.md) · [Legacy playground](https://xiaoosi.github.io/intelligent-ui/legacy/)
