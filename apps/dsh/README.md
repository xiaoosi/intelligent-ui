# Intelligent UI for DeepSeek Harness

Stream interactive React UI inline inside **DeepSeek Harness Web** replies — calculators, 2D curves & charts, sortable tables, LaTeX math formulas, rotatable 3D surfaces, and interactive quizzes that respond locally in a QuickJS-WASM sandbox with zero extra model calls.

[Live Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [React SDK](https://github.com/xiaoosi/intelligent-ui#quick-start) · [Component Kit](https://github.com/xiaoosi/intelligent-ui/tree/main/packages/kit)

[![Sine wave streaming demo: drag Amplitude mid-stream before <script> arrives, preserve edits when signal() lands, and adjust Frequency and Phase locally.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

[![Order checkout streaming demo: menu items stream progressively, steppers work before <script> arrives, and local reactive pricing stays in sync.](https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/order-checkout.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/order)

_Interactive streaming previews powered by `@xiaoosi/intelligent-ui` (20 fps). Controls respond mid-stream before `<script>` arrives and preserve user edits._

## Install

Tested with DeepSeek Harness Web `0.3.0-rc.4`. With the `dsh` CLI on your `PATH`:

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui
dsh web
```

Restart the Web host if it is already running, then start a new conversation in **Standard** mode with a configured model. The plugin uses the host's model connection and stores no API keys.

Try prompts like:

> 展示一个可调振幅、频率、相位的正弦曲线，顺便叠加导数曲线和切线

> 展示一个复利计算器，能调本金、收益率和年限并看增长曲线

> 画一个 3D 马鞍面 z = x² - y²，能拖着旋转看

> Give me a question about the simple present tense. Let me choose an answer and explain my mistake.

Try dragging a slider before the reply finishes — your edit survives when `<script>` arrives. Toggle **Source / Preview** below any block to inspect the raw `intelligent-ui` markup.

## Built-in Components (`@xiaoosi/intelligent-ui-kit`)

The plugin bundles 8 curated components from `@xiaoosi/intelligent-ui-kit` (all 7 `coreComponents` plus KaTeX `Formula` rendered via native MathML so zero external font requests are needed under strict CSP).

| Component   | Key Props                                                                            | Behavior                                                                                 |
| ----------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `Slider`    | `label`, `min`, `max`, `step`, `value`, `unit`, `onChange`                           | Numeric range control with live readout; direct setters accept edits before `<script>`.  |
| `Choice`    | `label`, `options`, `value`, `onChange`                                              | Segmented single-choice selector for switching presets, scenarios, or answers.           |
| `Toggle`    | `label`, `detail`, `checked`, `onChange`                                             | Boolean switch with optional hint text (e.g. `"+$35"`).                                  |
| `Metric`    | `label`, `value`, `unit`, `delta`, `tone`                                            | KPI readout card with optional trend badge (`positive` / `negative` / `neutral`).        |
| `Chart`     | `title`, `type` (`line`\|`area`\|`bar`\|`scatter`), `points`, `series`, `originAxes` | Interactive SVG chart for both business data and 2D math curves (pointer & keyboard).    |
| `Table`     | `title`, `columns`, `rows`                                                           | Scrollable data table with click-to-sort columns, numeric alignment, and streaming rows. |
| `Surface3D` | `title`, `grid`, `xLabel`, `yLabel`, `zLabel`                                        | Rotatable 3D heightfield `z = f(x, y)` on `<canvas>` (drag or arrow keys to orbit).      |
| `Formula`   | `tex`, `display`, `caption`                                                          | LaTeX math via KaTeX MathML (works offline under strict CSP with zero font loads).       |

Plus safe built-in HTML layout tags (`div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button`) with `onClick` on `<button>` and inline object `style`.

## How It Works

The host plugin registers a concise prompt section telling the model when and how to emit ` ```intelligent-ui ` fenced blocks. The web client handles the `intelligent-ui` Markdown fence slot and renders each block inside a sandboxed iframe (`sandbox="allow-scripts"`, strict CSP) running a QuickJS-WASM Web Worker.

### Minimal example

````markdown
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

## Security & Limits

- Each fence runs inside an isolated `sandbox="allow-scripts"` iframe (`default-src 'none'; worker-src blob:; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'`) with its own QuickJS-WASM Web Worker and zero registered host actions.
- State persists while the fence stays mounted; blocks exceeding 64,000 characters fall back to plain code display.
- Treat generated content as untrusted and never enter secrets. Want to embed custom React components or host actions in your own app? Use [`@xiaoosi/intelligent-ui`](https://github.com/xiaoosi/intelligent-ui#readme).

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

Run `pnpm check` and `pnpm exec playwright test tests/browser/dsh.spec.ts` to verify the build and streaming interactions.

</details>
