# Intelligent UI website

Run `pnpm --filter @intelligent-ui/website dev` from the repository root. Build with
`pnpm --filter @intelligent-ui/website build`. Serve `dist/` via HTTP. Routes use
hashes so the site also works below a subdirectory.

- Open `#examples` for the showcase or `#playground/waves` for the editor.
- The website consumes `@xiaoosi/intelligent-ui` from the workspace. The visual dependencies live in this app.
- `src/examples.ts` contains the six homepage examples plus the Playground-only Order checkout and Sandbox isolation examples. Replay sends growing
  snapshots, independent of any LLM provider. The example data and fare action
  are simulated. No API credentials are needed.
- `src/registry.tsx` supplies components and scoped actions. Only expose the actions
  needed for your host. For a Markdown host, let the host split out UI blocks and
  feed each block into a shared scope with a stable ID, one scope per response.
- Use trusted example code only in this local playground. The editor runs on
  explicit Run or Replay. Source text is never loaded from links. Generated CSS
  is not sandboxed. This site has not been reviewed as a public code runner.

Run `pnpm build:apps` and `pnpm exec playwright test website` to exercise the
production site in Chromium.
