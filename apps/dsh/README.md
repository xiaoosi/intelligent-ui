# Intelligent UI for DeepSeek Harness

Move a slider while DeepSeek is still answering. This plugin renders interactive charts and controls between Markdown paragraphs in **DeepSeek Harness Web**.

[![A sine wave and amplitude slider inside a DeepSeek Harness reply](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/dsh-preview.png)](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)

_Recorded in DSH Web with a simulated streaming response. The slider was moved before the script arrived._

## Install

Tested with DeepSeek Harness Web `0.3.0-rc.4`. With the `dsh` CLI on your PATH, run:

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
dsh web
```

Restart the Web host if it is already running. Start a new conversation in **Standard** mode with a configured model. The plugin uses the host's model connection and stores no API keys.

> Plot a sine wave and give me a slider to change its amplitude. Put the interactive chart inside an intelligent-ui fence.

Try moving the slider before the answer finishes. Select **Source** to inspect the markup and **Preview** to return to the chart.

## How it works

The host plugin adds a short instruction to the model prompt. The client handles the `intelligent-ui` language in DSH's Markdown fence slot. DSH renders surrounding text and other code blocks as usual.

````markdown
The orange curve shows the wave.

```intelligent-ui
<Wave amplitude={a.value ?? 1} frequency={2} />
<p>Adjust the height.</p>
<Range label="Amplitude" min={0} max={3} step={0.1}
  value={a.value ?? 1} onChange={v => a.value = v} />
<script>const a = signal(1)</script>
```

The frequency stays the same as you change the amplitude.
````

| Tag     | Input                                              | Behavior                                                                          |
| ------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `Range` | `label`, `min`, `max`, `step`, `value`, `onChange` | Sends one number. A direct setter can accept input before the signal declaration. |
| `Wave`  | `amplitude` (0–5), `frequency` (0–10)              | Plots a sine wave and updates it when either prop changes.                        |
| `Bars`  | `rows` with up to 80 entries                       | Adds each complete row as the response arrives. Values must be nonnegative.       |

```jsx
<Bars>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Bars>
```

## Scope and limits

Each fence has its own sandboxed iframe and SDK scope. QuickJS runs expressions in a Worker. The plugin registers no host actions. Replacing earlier text resets that fence. State lasts while the fence stays mounted. Input over 64,000 JavaScript string units falls back to native code display.

This alpha is for controlled demos. Treat generated content as untrusted and never enter secrets. The [React SDK](https://github.com/xiaoosi/intelligent-ui#readme) supports custom components in your own app.

## Remove

```sh
dsh plugin --profile web remove @xiaoosi/dsh-intelligent-ui
```

Restart DSH Web to apply the change.

<details>
<summary>Develop from a local checkout</summary>

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @xiaoosi/dsh-intelligent-ui build
dsh plugin --profile web add "link:$PWD/apps/dsh"
```

Run `pnpm check` and `pnpm exec playwright test dsh.spec.ts` with Chromium installed to verify the build and the streaming interaction.

</details>
