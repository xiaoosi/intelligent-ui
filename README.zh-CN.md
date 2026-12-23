# <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/icon-dark.svg" /><img src="https://raw.githubusercontent.com/xiaoosi/intelligent-ui/main/docs/media/icon.svg" width="32" height="32" alt="Intelligent UI icon" /></picture> Intelligent UI

[English](./README.md) · **简体中文**

**在 AI 对话流中直接流式输出交互式 React 组件。** 极简 API 与完全可扩展的组件协议——接入任意 UI 设计体系定义模型可生成的边界，原生桥接 React 与 CSS 生态，支持流式渲染、安全 JS 沙箱内的响应式联动与受限宿主 Action。

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[在线 Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [快速上手](#快速上手) · [API](#api) · [SDK 指南](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![正弦曲线流式演示：左侧在 <script> 到达前实时流式输出源码，右侧渲染桥接的 Mafs、KaTeX 与 Radix 滑块。流式中途将振幅从 1.5 拖至 2.6 并在 signal(1.5) 到达后保留，随后流畅调节频率与相位。](./docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**数学与交互可视化（`Mafs` + `KaTeX` + `Radix Slider`）**：在 `<script>` 尚未到达时直接拖动振幅从 `1.5` 到 `2.6`，`const a = signal(1.5)` 随后到达时保留用户修改，并可在沙箱内实时调节频率与相位，零二次模型请求。[在线体验正弦曲线](https://xiaoosi.github.io/intelligent-ui/#playground/waves)。

[![订单下单流式演示：菜单 <item> 逐条流式渲染，在 <script> 到达前即可点击 + 增加数量并在脚本执行后保留；切换配送并加购商品自动解锁满 $25 免运费；点击 Place order 调用经 Zod 校验的 actions.placeOrder 生成确认回执单。](./docs/media/order-checkout.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/order)

**动态业务下单流（`Order checkout` + `actions.placeOrder`）**：菜单 `<item>` 逐条流式出现，`+ / −` 步进器在 `<script>` 到达前即可点选；QuickJS `computed()` 本地实时计算小计与满 `$25` 免运费进度；点击 **Place order** 调用经 Zod 校验的受限宿主 Action 返回确认订单回执。[在线体验订单下单](https://xiaoosi.github.io/intelligent-ui/#playground/order)。

**更多在线示例** · [正弦曲线（`Mafs` + `KaTeX`）](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [动态下单（`购物车` + `Host Action`）](https://xiaoosi.github.io/intelligent-ui/#playground/order) · [弹簧动效（`物理曲线` + `CSS`）](https://xiaoosi.github.io/intelligent-ui/#playground/motion) · [主题实验室（`CSS 变量` + `WCAG`）](https://xiaoosi.github.io/intelligent-ui/#playground/theme) · [客舱选座（`Host Action`）](https://xiaoosi.github.io/intelligent-ui/#playground/seats) · [月度营收（`Recharts`）](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [支付流程（`Mermaid`）](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [沙箱隔离测试](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox)

---

## 为什么选择 Intelligent UI？

现有的生成式 UI 方案各有取舍：**HTML / `<iframe>` Artifacts** 以独立 HTML 文档形式运行，无法复用宿主的 React 组件库与 CSS 生态，也无法流式输出宿主 React 组件；**纯 JSON Schema UI** 虽然能复用宿主组件，却缺少本地脚本与响应式状态，难以独立完成复杂的本地交互与联动。

Intelligent UI 专为**对话流里的 inline 交互块**设计：

| 能力维度                   | HTML / `<iframe>` Artifacts                        | 纯 JSON Schema UI                | **Intelligent UI**                                                                       |
| -------------------------- | -------------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------- |
| **桥接 React & CSS 生态**  | 独立文档，无法直接复用宿主 React 组件库与 CSS 主题 | 可用宿主组件，但缺少本地脚本逻辑 | **原生支持宿主 React 组件与 CSS 生态**                                                   |
| **流式渲染**               | 仅支持纯 HTML，无法流式渲染宿主 React 组件         | 渐进展示，缺少本地预交互状态     | **增量流式渲染，支持 `<script>` 到达前预交互（保留用户修改）与 `<item>` 增量喂入**       |
| **多组件实时联动**         | frame 内临时拼装 DOM 脚本                          | 需二次请求模型或硬编码胶水逻辑   | **安全的 JS 沙箱，支持完备的 JS 计算能力与响应式 `signal()` / `computed()`，零二次请求** |
| **受限宿主能力（Action）** | 脆弱的 `postMessage` 桥接                          | 仅限写死的静态回调               | **双向 Zod 校验的 `defineAction`**                                                       |
| **极简 API 与可扩展边界**  | 自由度高但难以约束设计体系规范                     | 需维护固定 Schema 规范           | **极简 API，可接入任意 UI 设计体系，精确定义模型可生成的组件与能力边界**                 |
| **完整沙箱隔离**           | 浏览器 iframe 隔离                                 | 无脚本运行时                     | **独立 Web Worker 中的 QuickJS-WASM，带严格资源配额**                                    |

---

## 架构设计

```mermaid
flowchart LR
  Stream["Streamed Markup"] --> Compiler["Incremental Compiler"]

  Compiler -->|HTML Tags| HTML["HTML Allowlist"]
  Compiler -->|Components| Zod["Zod Props &amp; Items"]
  Compiler -->|Scripts &amp; Bindings| VM["QuickJS Worker"]

  HTML --> React["React Renderer"]
  Zod --> React

  React -->|Events| VM
  VM -->|Patches| React
  VM <-->|Zod I/O| Actions["Host Actions"]
```

- **极简 API，完全可扩展并定义模型生成边界。** 用 `defineComponent` 接入任意 UI 设计体系（`shadcn/ui`、`Radix UI`、`Ant Design`、`MUI`、`Recharts`、`Mafs`、`Mermaid`、Tailwind 或自研组件库）。你注册的组件与 Zod Schema 即精确界定了模型可生成的边界，并天然继承宿主主题、暗黑模式与字体。
- **流式渲染。** 边输出边增量渲染——包含预交互能力（`v => a.value = v`、`() => answer.value = "goes"` 在 `<script>` 到达前即可生效并保留用户输入），以及数组属性逐条 `<item>` 增量喂入。
- **安全 JS 沙箱与响应式组件联动。** 在隔离的 QuickJS-WASM Web Worker 中提供完备的 JS 计算能力与响应式 `signal()` / `computed()`，支持任意已注册组件之间的本地实时联动，无需再次请求模型。
- **受限且类型安全的宿主 Action。** 通过双向 Zod 校验的 `defineAction` 按需向模型开放受控的宿主能力。
- **严格沙箱隔离。** 模型生成的脚本不接触主线程、DOM 与网络，受内存、栈深、CPU 中断与回包配额约束；纯静态内容不启动任何 Worker。

---

## 快速上手

```sh
npm install @xiaoosi/intelligent-ui zod@^4
```

```tsx
import { useEffect, useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

// 通过 defineComponent 定义可供模型使用的 React 组件
const Range = defineComponent({
  name: 'Range',
  description: '数值滑块',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    value: z.number(),
    onChange: event(z.number()), // 声明事件回调参数，由 Zod 校验
  },
  component: ({ label, min, max, value, onChange }) => (
    <label className="row">
      <span>
        {label}：{value}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
    </label>
  ),
});

const Meter = defineComponent({
  name: 'Meter',
  description: '可视化进度条',
  props: { value: z.number(), max: z.number() },
  component: ({ value, max }) => (
    <div className="meter">
      <div
        className="meter-fill"
        style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
      />
    </div>
  ),
});

const components = [Range, Meter];

// 模型输出的交互块：混排原生 HTML、宿主 CSS class、自定义 React 组件与响应式脚本
const reply = `
<section class="card">
  <h3>团队版费用估算</h3>
  <p>席位数：<strong>{seats.value ?? 5}</strong> · 月费合计：<strong>\${total.value ?? 60}</strong></p>
  <Meter value={total.value ?? 60} max={240} />
  <Range label="席位数" min={1} max={20} value={seats.value ?? 5} onChange={v => seats.value = v} />
</section>
<script>
  const seats = signal(5)
  const total = computed(() => seats.value * 12)
</script>
`;

export default function App() {
  // 用定时器模拟大模型的流式输出过程
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setCursor((n) => (n >= reply.length ? reply.length : n + 6));
    }, 35);
    return () => clearInterval(timer);
  }, []);

  // 将截至当前的累计文本交给 StreamRenderer 即可实时渲染与交互
  return (
    <StreamRenderer content={reply.slice(0, cursor)} components={components} />
  );
}
```

### 接入大模型

用同一份 `components`（及可选的 `actions`）调用 `generatePrompt` 生成系统提示词发给模型，再把模型流式返回的累计文本直接交给 `<StreamRenderer />` 即可：

```tsx
import { generatePrompt, StreamRenderer } from '@xiaoosi/intelligent-ui';

// 1. 生成发给任意大模型的系统提示词（直接取 .text，或按段自由拼装改造）
const prompt = generatePrompt(components, actions);
export const systemPrompt = prompt.text;
/*
generatePrompt([Range, Meter]).text 实际生成的提示词内容：

## Output Format & Markup
- Return only streaming UI markup: no Markdown fences, comments, imports, fragments (<>), or document wrapper. Close every tag.
- Use only registered components and these built-in HTML layout tags: div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button.
- Native HTML attributes: class, className, object style (e.g. style={ { color: "red" } }; no CSS strings or <style> tags), title, role, aria-label, disabled. Native <button> supports onClick.
- Props: quoted strings, boolean shorthand (e.g. disabled), and {JS expressions} for numbers or dynamic values (e.g. min={-180}). Only JavaScript goes inside braces; never return JSX from callbacks such as .map(). Pass each prop once (as an attribute or a child tag).

## Reactivity & <script>
- Output UI before <script> so controls render and accept input as soon as they arrive.
- Inside <script>, use only top-level const declarations and named synchronous functions.
- Built-ins: signal, computed, Math, Number, Boolean, String, Array, Object, JSON, Date, RegExp, Map, Set, Promise, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent. No browser DOM, network, timers, modules, or React hooks.
- Read signals and computed values via .value. Scripts share one scope; declare every dependency BEFORE use (even inside functions) and never redeclare.
- Pre-declaration interaction: UI may reference signals before <script> arrives using literal defaults ({x.value ?? 2}) and direct setters (onChange={v => x.value = v} or onClick={() => choice.value = "a"}); user edits are preserved when signal(...) arrives. Named callbacks activate after <script> executes.
- Event schemas below describe positional callback arguments, not DOM events.

## Example
<p>Total: {total.value ?? 6}</p>
<button onClick={() => x.value = 10}>Set 10</button>
<script>
  const x = signal(2)
  const total = computed(() => x.value * 3)
</script>

## Registered Components (one JSON object per line)
{"name":"Range","description":"数值滑块","props":{"type":"object","properties":{"label":{"type":"string"},"min":{"type":"number"},"max":{"type":"number"},"value":{"type":"number"}},"required":["label","min","max","value"],"additionalProperties":false},"events":{"onChange":[{"type":"number"}]}}
{"name":"Meter","description":"可视化进度条","props":{"type":"object","properties":{"value":{"type":"number"},"max":{"type":"number"}},"required":["value","max"],"additionalProperties":false},"events":{}}
*/

// 2. 将模型累计输出的文本直接传给渲染器（重新生成时更换 key）
<StreamRenderer
  key={replyId}
  content={replyText}
  components={components}
  actions={actions}
/>;
```

---

## API

### `defineComponent({ name, description?, props, component })` 与 `event(...schemas)`

用一份定义同时完成运行时属性校验和模型提示词生成。

```ts
const Slider = defineComponent({
  name: 'Slider', // 大写字母开头的标签名
  description: '选择一个数值',
  props: {
    value: z.number().min(0).max(100), // Zod Schema -> 校验后的属性
    onChange: event(z.number()),       // 按位置声明事件参数；未就绪时为 undefined
  },
  component: ({ value, onChange }) => (/* 你的 React 组件 */),
});
```

### `defineAction({ name, description?, input, output, handler })`

声明受限宿主能力，沙箱脚本可通过 `await actions.<name>(input)` 调用，宿主在调用前后通过 Zod 做双向校验。

```ts
const quote = defineAction({
  name: 'quote',
  description: '按席位数实时查询报价',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }, { abortSignal }) => ({ total: seats * 12 }),
});
```

### `generatePrompt(components, actions?)`

返回分段的 `GeneratedPrompt` 对象：可直接发送 `.text`，也可以按段（`markup`、`arrays`、`reactivity`、`example`、`components`、`actions`）自由拼接或插入自己的样式/设计体系规范。纯本地函数，不发起网络请求。

```ts
const p = generatePrompt(components, actions);

// 直接使用完整提示词：
const full = p.text;

// 或插入自己的 Tailwind / 设计体系约定后重新拼接：
const custom = [
  p.markup,
  'Use Tailwind utility classes (e.g. rounded-xl border p-4).',
  p.arrays,
  p.reactivity,
  p.example,
  p.components,
  p.actions,
]
  .filter(Boolean)
  .join('\n\n');
```

### `<StreamRenderer />`

增量解析并渲染累计输出文本（流式输出与完整静态文本用法完全一致）。

| 属性              | 类型                   | 说明                                                                                               |
| ----------------- | ---------------------- | -------------------------------------------------------------------------------------------------- |
| `content`         | `string`               | 截至当前的累计文本。                                                                               |
| `components`      | `Definition[]`         | 通过 `defineComponent` 注册的自定义 React 组件列表（内置安全 HTML 布局标签，可与自定义组件混排）。 |
| `actions`         | `Action[]`             | 可选，暴露给沙箱 `actions.*` 的宿主 Action 列表。                                                  |
| `onError`         | `(err: Error) => void` | 可选，编译、沙箱执行或组件渲染报错回调。                                                           |
| `actionTimeoutMs` | `number`               | 单个 Action 的超时毫秒数（默认 `15000`）。                                                         |
| `maxWorkers`      | `number`               | 可选，限制整个 SDK 实例的并发 Worker 上限（默认不限制）。                                          |

### 模型输出语法速览

- **状态与计算值**：在 `<script>` 中使用 `const x = signal(2)` 与 `const y = computed(() => x.value * 3)`，通过 `.value` 读取。
- **声明前预交互**：`{x.value ?? 2}`、`onChange={v => x.value = v}` 以及 `onClick={() => choice.value = "a"}` 在 `<script>` 到达前即可交互并保留状态。
- **调用宿主 Action**：在 `async function` 中使用 `try { const r = await actions.quote({ seats: x.value }) } catch { ... }`。
- **增量数组数据**：`<Chart><rows><item label="Jan" value={12} /></rows></Chart>` 可按条校验并增量渲染数据。

<details>
<summary><strong>进阶：跨多个 Markdown 分块共享状态（<code>createScope</code>）</strong></summary>

仅当同一条 AI 回复中存在**被 Markdown 段落隔开的多个独立交互块需要共享 `signal()` 状态**，或需要通过 `scope.finish()` 做严格的流结束完整性校验时使用：

```tsx
const scope = createScope({ components, actions, onError });
scope.update({ blockId: 'controls', content: block1Text, streaming: true });
scope.update({ blockId: 'chart', content: block2Text, streaming: true });
scope.finish();  // 回复结束时关闭所有块
scope.dispose(); // 视图卸载时释放 Worker

<StreamRenderer scope={scope} blockId="controls" />
<StreamRenderer scope={scope} blockId="chart" />
```

更多关于作用域、`userId` Action 上下文、流式数据标签和诊断配额的细节见 [SDK 指南](./docs/sdk.md)。

</details>

---

## 可选官方组件套件（`@xiaoosi/intelligent-ui-kit`）

不想从零封装常用对话组件？可以直接搭配可选的[官方组件包](./packages/kit)（内置 `Slider`、`Choice`、`Toggle`、`Metric`、`Chart`、`Table`、`Surface3D`，以及按需子路径 `/formula` KaTeX 公式与 `/diagram` Mermaid 图解），自带自动适配 Tailwind / shadcn 变量的轻量样式与可选 `tailwindPrompt` 片段：

```tsx
import '@xiaoosi/intelligent-ui-kit/styles.css';
import { coreComponents, tailwindPrompt } from '@xiaoosi/intelligent-ui-kit';
import { Formula } from '@xiaoosi/intelligent-ui-kit/formula';
import { Diagram } from '@xiaoosi/intelligent-ui-kit/diagram';
```

---

## DeepSeek Harness 插件

想在 [DeepSeek Harness](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui) 中开箱即用？安装 [DSH 插件](./apps/dsh)，即可在 Markdown 段落之间直接渲染 `intelligent-ui` 代码块：

```sh
dsh plugin add @xiaoosi/dsh-intelligent-ui
```

---

## 安全边界与运行环境

- **沙箱隔离**：模型生成的脚本运行在独立 Web Worker 的 QuickJS-WASM 虚拟机内，无 DOM 与网络权限，并内置内存、栈深与 CPU 执行配额（详见 [资源限制与诊断](./docs/sdk.md#limits-and-diagnostics)）。
- **宿主边界**：CSS 样式与业务权限由宿主掌控。已注册的 Action 可被模型生成的脚本直接调用，请在 `handler` 中统一处理鉴权、限流与敏感操作确认。
- **运行环境**：React 18.2 或 19，以及支持 Module Worker 和 WebAssembly 的现代浏览器。

## 本地开发

需要 Node.js 22+ 与 pnpm：

```sh
pnpm install --frozen-lockfile
pnpm dev       # 启动官网与 Playground
pnpm dev:demo  # 启动 SDK 示例
pnpm check     # 格式检查、构建、类型检查与单元测试
```
