# React SDK

[Quick start](../README.md) · [Interactive examples](https://xiaoosi.github.io/intelligent-ui/#examples)

## Streaming a reply

Run `pnpm dev:demo` for the local SDK examples.

For a single block, pass the cumulative string directly to
`<StreamRenderer content={source} components={components} actions={actions} />`
(works identically whether `source` is still growing or already complete).
Remount with a new key for a replacement message.

Only reach for `createScope` when one AI response contains **multiple separate
UI blocks** (for example, separated by Markdown prose) that need to share
signal state. Create one `createScope({ components, actions, onError })` per
response, render each block with
`<StreamRenderer scope={scope} blockId="controls" />`, call
`scope.update({ blockId, content, streaming })` on each snapshot, call
`scope.finish()` after the last block, and `scope.dispose()` on teardown. See
[the demo](../demo/main.tsx) for multi-block shared computed state.

- HTML and registered React components render on the main thread. Bindings,
  event handlers and complete script bodies run in QuickJS in a dedicated Worker.
  Serve the emitted worker alongside the ESM entry.
- A direct setter like `onChange={v => cut.value = v}` or
  `onClick={() => answer.value = "goes"}` can write before
  `const cut = signal(0)` arrives. A literal after `??` is local to the view.
  Scripts may reference earlier declarations only.
- Use controlled examples only. This prototype does not provide production
  isolation, CSS filtering, arbitrary JSX or Markdown.
  A compiler or runtime error stops its scope. Dispose it before retrying.

## Streaming data tags

Open the chart example with `?chart`. A registered prop can be written once,
either as an attribute or a direct child tag. Other children remain React
content. Object fields can use both forms, too. For example, a component with
`data: z.array(z.object({ x: z.string(), y: z.number() })).default([])` accepts

```jsx
<Chart>
  <data>
    <item x="Jan" y={100} />
    <item>
      <x>Feb</x>
      <y>120.5</y>
    </item>
    <item x="Mar" y={forecast.value ?? 150} />
  </data>
</Chart>
```

Plain strings grow as text arrives. Numeric and boolean text waits for a closing
tag. Arrays expose a contiguous prefix of valid items. A valid object can be
published while nested arrays are still growing. An outstanding expression
holds its place until it resolves. Use literal fallbacks to show initial values.

Use a single expression for a dynamic field, or a callback such as
`<onChange>{v => rate.value = v}</onChange>` for a registered event.
An expression like `data={rows.value.map(normalize)}` is evaluated as a whole.
Use data tags for incremental delivery. The demo uses ordinary Zod objects and
arrays with empty defaults. Custom schema transforms are not a streaming contract.

## Model evaluation

Use `generatePrompt(components, actions?)` with the same definitions passed to
the renderer. It returns a structured `GeneratedPrompt` object (`text`,
`markup`, `arrays`, `reactivity`, `example`, `components`, `actions`) so you can
send `.text` directly or recompose sections with your own styling/design-system
rules. `arrays` is included only when a component declares an array prop, and
`actions` is included only when host actions are registered.

From the repository root, run `pnpm build` and install Playwright Chromium. Use
`pnpm eval:smoke` to check all 30 fixtures offline. These are reference
answers for testing the harness, not model samples.

For a paid run set `MODEL_BASE_URL`, `MODEL_NAME` and `MODEL_API_KEY` in the
shell or a local ignored .env file. Use an OpenAI-compatible Chat Completions
endpoint supporting streaming and usage reports. Then run

```sh
pnpm eval:generate test-results/run1
pnpm eval:score test-results/run1
```

Generation makes one request per task without retries. The first request runs
alone, then up to three run concurrently. Set `TASK_IDS=slider-0,table-1` to
restrict the run or `MAX_TOKENS=2048` to override the default 8192 output cap.
Use a fresh directory for each run. The CLI saves the prompt, cases, timing,
usage and streamed text. It does not pass credentials to the renderer.

Scoring runs separately in Chromium with external requests blocked. It replays
the recorded chunk times, compares numeric outputs, chart points and ordered
rows, moves sliders, and clicks reset where requested. It writes report.json
and exits nonzero on failures. DOM arrival and first enabled slider times are
replay estimates, not paint times. A passing result does not grade visual
quality, ordering of script tags, or whether streaming was perceptible. Those
observations are reported separately where available. Use controlled test
prompts only. The runtime has not been reviewed for hostile code.

## Host actions

Open `?actions` for a local quote example. Define a capability in trusted host
code, then register it on the scope that should have access.

```ts
const readQuote = defineAction({
  name: 'readQuote',
  input: z.strictObject({ quantity: z.number().int().min(1).max(50) }),
  output: z.strictObject({ total: z.number() }),
  handler: ({ quantity }, { abortSignal }) =>
    pricing.quote(quantity, { signal: abortSignal }),
});
const actions = [readQuote];
const prompt = generatePrompt(components, actions).text;
// Pass directly to <StreamRenderer content={text} components={components} actions={actions} />
// Optional: pass userId on <StreamRenderer> or createScope to forward a trusted
// caller identity to action handlers via ctx.userId (never trusted from model input).
// Or share across multiple blocks with createScope({ components, actions, actionTimeoutMs: 15000 })
```

The guest can call `await actions.readQuote({quantity: 5})` inside an async
function. Both directions are validated. Unregistered names, invalid inputs or
outputs, busy, timeout and handler failures reject with fixed error codes.
Disposal aborts in-flight requests and ignores late results. For concurrent
requests within a live scope, use a request counter to implement latest-wins
behavior as in [the demo](../demo/actions.tsx).

Registration allows calls without a user gesture. The host owns authentication,
authorization, confirmation, rate limits and idempotency. Never grant a
sensitive action based on a generated button or prompt. Abort is cooperative
and cannot undo external side effects.

## Limits and diagnostics

A malformed array item stops publication at the first invalid index and reports
it alongside the valid prefix. Component exceptions are isolated by React error
boundaries. Fatal syntax or VM failures stop the current scope, retain existing
markup and disable its event channel. Other scopes keep running. CSS is host
policy. This prototype has not passed an independent security audit.

A scope accepts 128 KiB of source and 64 blocks. A block supports 2,000 nodes
and depth 64. Dedicated Workers are uncapped by default; pass `maxWorkers` to
`createScope` or `<StreamRenderer>` to enforce an SDK-wide concurrency cap. Each
VM uses a 16 MiB heap cap, 512 KiB stack setting, 50 ms interrupt deadline per
command group, 128 pending jobs per command and a 64 KiB outgoing patch budget.
Each scope allows 8 concurrent host requests and 256 total calls. Dispose scopes
when their views are retired.

Run `pnpm build && node eval/bench.mjs` to measure cumulative synchronous
numeric appends and sibling render counts in Chromium. The benchmark uses one
warm-up and the median of seven runs. It excludes networking, real chart drawing
and dynamic scripts. Closed prefixes are cached and invalidated from the first
changed child. Final props still go through the complete Zod schema.
