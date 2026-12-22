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
