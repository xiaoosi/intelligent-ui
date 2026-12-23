# Intelligent UI

[English](./README.md) · **简体中文**

**在 AI 对话流中直接流式输出交互式 React 组件。** 无缝桥接你现有的 React 与 CSS 生态，支持流式渲染与预交互、安全 JS 沙箱内的响应式组件联动，以及双向 Zod 校验的受限宿主 Action。

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[在线 Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [快速上手](#快速上手) · [API](#api) · [SDK 指南](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![Playground 分屏演示：左侧流式输出标记并带有游标与 No <script> yet 标识；右侧实时渲染桥接的 Mafs、KaTeX 与 Radix 组件。在 <script> 到达前将振幅从 1.5 调到 2.6，随后声明到达时保留 2.6，最后切换暗黑模式直接继承宿主 CSS 主题。](./docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**左侧：`<script>` 到达前的流式源码游标。右侧：真实桥接的 `Mafs` + `KaTeX` + `Radix UI` 组件与 QuickJS 状态面板。** 流式输出中途暂停把振幅从 `1.5` 拖到 `2.6`，继续生成并在 `const a = signal(1.5)` 到达后保留 `2.6`，最后一键切换暗黑模式，所有流式组件直接随宿主 CSS 同步换肤。[在线体验](https://xiaoosi.github.io/intelligent-ui/#playground/waves)。

**更多在线示例** · [正弦曲线（`Mafs` + `KaTeX` + `Radix`）](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [月度营收（`Recharts`）](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [支付流程（`Mermaid`）](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [实时报价（`Host Action`）](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [京都预算（`Signal 联动`）](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [沙箱隔离测试](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox)

---

## 为什么选择 Intelligent UI？

现有的生成式 UI 方案各自存在结构性取舍：**HTML / `<iframe>` Artifacts** 运行在独立文档上下文里，无法直接复用宿主的 React 组件库与 CSS 主题（流式重写 `srcdoc` 也容易重置用户输入状态）；**纯 JSON Schema UI** 虽然能复用宿主组件，却缺少本地脚本与响应式状态，一调参数就要再请求模型或写死宿主胶水逻辑。

Intelligent UI 专为**对话流里的 inline 交互块**设计：

| 能力维度                   | HTML / `<iframe>` Artifacts                            | 纯 JSON Schema UI                | **Intelligent UI**                                                                       |
| -------------------------- | ------------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------- |
| **桥接 React & CSS 生态**  | 独立文档，无法直接复用宿主 React 组件库与 CSS 主题     | 可用宿主组件，但缺少本地脚本逻辑 | **原生支持宿主 React 组件与 CSS 生态**                                                   |
| **流式渲染**               | 部分支持（重写 `srcdoc` 易重置状态，无声明前状态语义） | 渐进展示，缺少本地预交互状态     | **增量流式渲染，支持 `<script>` 到达前预交互（保留用户修改）与 `<item>` 增量喂入**       |
| **多组件实时联动**         | frame 内临时拼装 DOM 脚本                              | 需二次请求模型或硬编码胶水逻辑   | **安全的 JS 沙箱，支持完备的 JS 计算能力与响应式 `signal()` / `computed()`，零二次请求** |
| **受限宿主能力（Action）** | 脆弱的 `postMessage` 桥接                              | 仅限写死的静态回调               | **双向 Zod 校验的 `defineAction`**                                                       |
| **完整沙箱隔离**           | 浏览器 iframe 隔离                                     | 无脚本运行时                     | **独立 Web Worker 中的 QuickJS-WASM，带严格资源配额**                                    |

---

## 架构设计

```mermaid
flowchart TD
  Stream["Streamed Markup"] --> Compiler["Incremental Compiler"]

  Compiler -->|"HTML &lt;tag&gt;"| HTML["HTML Allowlist"]
  Compiler -->|"Registered &lt;Component&gt;"| Zod["Zod Props &amp; Streaming &lt;item&gt;"]
  Compiler -->|"Bindings &amp; &lt;script&gt;"| VM["QuickJS Worker (Signals)"]

  HTML --> React["React Renderer (Host CSS &amp; Theme)"]
  Zod --> React

  React -->|"Typed Events"| VM
  VM -->|"State Patches"| React
  VM <-->|"Zod I/O"| Actions["Host Actions"]
```

- **直接桥接现有 React & CSS 生态。** 用 `defineComponent` 注册任意现有组件（`Radix UI`、`shadcn/ui`、`Recharts`、`Mafs`、`KaTeX`、`Mermaid`、Tailwind 或你自己的 Design System），天然继承宿主主题、暗黑模式与字体。
- **流式渲染。** 边输出边增量渲染——包含预交互能力（`v => a.value = v`、`() => answer.value = "goes"` 在 `<script>` 到达前即可生效并保留用户输入），以及数组属性逐条 `<item>` 增量喂入。
- **安全 JS 沙箱与响应式组件联动。** 在隔离的 QuickJS-WASM Web Worker 中提供完备的 JS 计算能力与响应式 `signal()` / `computed()`，滑块、开关、图表和摘要本地实时联动，无需再次请求模型。
- **受限且类型安全的宿主 Action。** 用双向 Zod 校验的 `defineAction` 按需开放业务能力，校验在宿主侧完成，不泄露宿主内部异常。
- **严格沙箱隔离。** 模型脚本不接触主线程、DOM 与网络，受内存、栈深、CPU 中断与回包配额约束；纯静态内容不启动任何 Worker。

[![Playground 中的宿主 Action 日志与沙箱隔离演示：实时记录经 Zod 校验的 actions.price() 调用，随后演示未注册 Action 拦截、非法入参拦截，以及死循环在 50ms 内被 QuickJS 中断而主线程心跳持续运行。](./docs/media/sandbox-actions.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/shop)

**受限宿主 Action 与沙箱隔离实测：** 发起经 Zod 校验的 `actions.price` 报价请求并实时查看调用日志，随后测试未注册调用拦截、非法入参拦截，以及死循环在 50 ms 内被 QuickJS 熔断而主线程心跳照常运行。[体验实时报价](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [体验沙箱测试](https://xiaoosi.github.io/intelligent-ui/#playground/sandbox)。

---

## 快速上手

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

在任意 Vite React + TypeScript 项目中替换 `src/App.tsx` 并运行 `npm run dev`（无需 API Key）。下面的示例模拟了真实流式输出，在一个交互块里同时演示 **原生 HTML、宿主 CSS 样式、自定义 React 组件混排，以及 `signal()` / `computed()` 响应式联动**——流式吐字过程中拖动滑块，文字与进度条会立刻同步响应并保留你的选择：

```tsx
import { useEffect, useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

const Range = defineComponent({
  name: 'Range',
  description: '数值滑块',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    value: z.number(),
    onChange: event(z.number()),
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

// 模拟模型流式输出：HTML + CSS class + 自定义 React 组件 + 响应式脚本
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
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setCursor((n) => (n >= reply.length ? reply.length : n + 6));
    }, 35);
    return () => clearInterval(timer);
  }, []);

  return (
    <StreamRenderer content={reply.slice(0, cursor)} components={components} />
  );
}
```

### 接入大模型

用同一份 `components`（及可选的 `actions`）调用 `generatePrompt` 生成系统提示词发给模型，再把模型流式返回的累计文本直接交给 `<StreamRenderer />` 即可：

```tsx
import { generatePrompt, StreamRenderer } from '@xiaoosi/intelligent-ui';

// 1. 生成发给任意大模型的系统提示词
export const systemPrompt = generatePrompt(components, actions);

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

根据注册的组件与 Action 生成系统提示词（包含标签契约、Zod Schema、事件参数、流式 `<item>` 写法和 Action 说明），纯本地函数，不发起网络请求。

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

## DeepSeek Harness 插件

想在 [DeepSeek Harness Web](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui)（已验证 `0.3.0-rc.4`）中开箱即用？安装 [DSH Web 插件](./apps/dsh)，即可在 Markdown 段落之间直接渲染 `intelligent-ui` 代码块：

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
```

在线体验内置示例：[英语练习](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) · [复利曲线](https://xiaoosi.github.io/intelligent-ui/#playground/compound)。

---

## 运行环境、安全边界与本地开发

- **运行环境：** React 18.2 或 19，以及支持模块化 Web Worker 和 WebAssembly 的现代浏览器。
- **沙箱配额：** 每个 QuickJS 虚拟机强制 16 MiB 堆上限、512 KiB 栈上限、单批 50 ms CPU 中断、128 微任务上限与 64 KiB 回包预算。
- **Alpha 安全说明：** SDK 不隔离 CSS（样式属于宿主策略）；模型脚本可以在未点击按钮时调用已注册的 Action，请务必在宿主处理函数中校验权限、限流并对敏感操作要求用户确认。详见 [资源限制与诊断](./docs/sdk.md#limits-and-diagnostics)。
- **本地开发**（Node.js 22+ 与 pnpm）：
  ```sh
  pnpm install --frozen-lockfile
  pnpm dev        # 启动官网与 Playground
  pnpm dev:demo   # 启动 SDK 示例
  pnpm check      # 格式检查、构建、类型检查与单元测试
  ```
