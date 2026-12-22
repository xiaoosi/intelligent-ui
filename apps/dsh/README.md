# Intelligent UI for DeepSeek Harness

An experimental inline Markdown renderer for **DeepSeek Harness Web 0.3.0-rc.4**. The host contributes a short prompt. The client renders only fences named `intelligent-ui`. DSH handles the surrounding Markdown and other code blocks.

## Install the local build

From the monorepo root, with dependencies installed and the DSH CLI on PATH:

```sh
pnpm --filter @xiaoosi/dsh-intelligent-ui build
dsh plugin --profile web add "link:$PWD/apps/dsh"
dsh web
```

For a packed build use `dsh plugin --profile web add /absolute/path/to/dsh-intelligent-ui.tgz` instead. Restart the Web host after installation. Use the Standard preset. Try asking for a sine wave with a slider for amplitude. The plugin does not configure a model or store API keys.

## Example assistant response

The wave repeats twice per cycle.

```intelligent-ui
<Wave amplitude={a.value ?? 1} frequency={2} />
<p>Adjust the height.</p>
<Range label="Amplitude" min={0} max={3} step={0.1} value={a.value ?? 1} onChange={v => a.value = v} />
<script>const a = signal(1)</script>
```

The frequency stays the same.

For a growing bar chart, use `<Bars><rows><item label="Jan" value={12} /></rows></Bars>`. Append each new item inside `rows`. The first version includes Range, Wave and Bars, alongside the SDK's HTML subset. Wave accepts amplitude 0–5 and frequency 0–10. Bars accepts up to 80 nonnegative values.

## Boundaries

Each fence owns one sandboxed iframe and its own SDK scope. A direct setter works before the trailing script. State lives for the mounted fence. Editing a previous prefix starts a fresh scope. No host actions are exposed. Source switches back to the native code display. Fences above 64,000 JS string units use the native display.

This alpha is for controlled demos. The iframe has an opaque origin and a restrictive content policy. It still displays model-authored content. Do not enter secrets. The build pins the SDK worker format and fails on incompatible upgrades. Run `pnpm exec playwright test dsh.spec.ts` from the monorepo root after building.

Remove with `dsh plugin --profile web remove @xiaoosi/dsh-intelligent-ui` and restart DSH.
