# Intelligent UI

Experimental React renderer for append-only UI source. From the workspace root run
`pnpm --filter @xiaoosi/intelligent-ui dev`. Drag the slider before continuing
the simulated stream. The second block should use the chosen discount.

For a single block, pass the cumulative string to
`<StreamRenderer content={source} streaming={!done} components={components} />`.
Remount with a new key for a replacement message.

For multiple blocks, create one `createScope({ onError })` per response.
Render each with `<StreamRenderer scope={scope} blockId="controls" components={components} />`.
Call `scope.update({ blockId, content, streaming })` on each snapshot, closing each
block with `streaming: false`. Call `scope.finish()` after the last block.
Events remain active until `scope.dispose()` on teardown. See [the demo](demo/main.tsx)
for component registration, Zod event schemas, and a shared computed value.

- HTML and registered React components render on the main thread. Bindings,
  event handlers and complete script bodies run in QuickJS in a dedicated Worker.
  Serve the emitted worker alongside the ESM entry.
- A direct setter like `onChange={v => cut.value = v}` can write before
  `const cut = signal(0)` arrives. A literal after `??` is local to the view.
  Scripts may reference earlier declarations only.
- Use controlled examples only. This prototype does not provide production
  isolation, CSS filtering, arbitrary JSX, async host actions or Markdown.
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

Use `generatePrompt(components)` with the same definitions passed to the
renderer. It emits layout and scripting rules, Zod input schemas, positional
event arguments and illustrative nested item structures. Examples describe
shape only. Custom refinements may require more instructions.

From this package, run `pnpm build` and install Playwright Chromium. Use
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
