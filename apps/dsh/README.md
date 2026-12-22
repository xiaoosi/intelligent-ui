# Intelligent UI for DeepSeek Harness

Let readers try an answer, compare options or change a calculation inside a **DeepSeek Harness Web** reply. The model combines HTML, local state and registered React components. A click updates the reply locally without another model call.

[Try an English quiz](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) · [Explore compound interest](https://xiaoosi.github.io/intelligent-ui/#playground/compound) · [Register your own React components with the SDK](https://github.com/xiaoosi/intelligent-ui#quick-start)

[![A sine wave and amplitude slider inside a DeepSeek Harness reply](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/dsh-preview.png)](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)

_Recorded in DSH Web with a simulated streaming response. The slider was moved before the script arrived._

## Install

Tested with DeepSeek Harness Web `0.3.0-rc.4`. With the `dsh` CLI on your PATH, run:

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
dsh web
```

Restart the Web host if it is already running. Start a new conversation in **Standard** mode with a configured model. The plugin uses the host's model connection and stores no API keys.

> Give me a question about the simple present tense. Let me choose an answer and explain my mistake.

> 展示一个复利曲线

Try moving the slider before the answer finishes. Select **Source** to inspect the markup and **Preview** to return to the chart.

## How it works

The host plugin adds a short instruction to the model prompt. The client handles the `intelligent-ui` language in DSH's Markdown fence slot. DSH renders surrounding text and other code blocks as usual.

### Build an interaction with HTML alone

````markdown
Choose the right verb.

```intelligent-ui
<article>
  <small>英语练习 · 选词填空</small>
  <h3>She ___ to work every day.</h3>
  <button onClick={() => answer.value = "go"}>go</button>
  <button onClick={() => answer.value = "goes"}>goes</button>
  <button onClick={() => answer.value = "going"}>going</button>
  <p>{(answer.value ?? "") === "" ? "选一个答案试试。" : answer.value === "goes" ? "答对了！She 是第三人称单数，动词用 goes。" : "再试试，注意主语 She 和一般现在时。"}</p>
</article>
<script>const answer = signal("")</script>
```
````

**Available HTML** `div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button`. Use `onClick` on buttons. Only object expressions work for `style`. Raw SVG, canvas, native inputs, imports and arbitrary React code are outside this vocabulary.

### Add registered components

The plugin includes four components. The SDK lets apps register their own. The website’s travel and shopping components are specific to that app.

| Tag         | Input                                              | Behavior                                                                               |
| ----------- | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `LineChart` | `points`, optional `label`, `xLabel`, `unit`       | 1–500 numeric `{x,y}` pairs in x order. Hover or use the arrow keys to inspect values. |
| `Range`     | `label`, `min`, `max`, `step`, `value`, `onChange` | Sends one number. A direct setter can accept input before the signal declaration.      |
| `Wave`      | `amplitude` (0–5), `frequency` (0–10)              | Plots a sine wave and updates it when either prop changes.                             |
| `Bars`      | `rows` with up to 80 entries                       | Adds each complete row as the response arrives. Values must be nonnegative.            |

```jsx
<Bars>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Bars>
```

For a calculated curve, use `points={Array.from({length:31}, (_, x) => ({x, y:10000 * 1.08 ** x}))}`. For streamed measurements, append individual `<item x={0} y={12} />` tags inside `<LineChart><points>…</points></LineChart>`.

Put UI first and `<script>` last. Pair `value={r.value ?? 8}` with `onChange={v => r.value = v}`. A direct setter can bind the input early. A formula referencing several inputs waits for their bindings. A later `const r = signal(8)` preserves earlier user edits. Declare script dependencies before use.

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
