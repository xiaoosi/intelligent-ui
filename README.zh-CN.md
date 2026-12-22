# Intelligent UI

[English](./README.md) · **简体中文**

**在 AI 对话流中直接流式输出交互式 React 组件。** 无缝桥接你现有的 React 与 CSS 生态，支持边生成边操作、响应式组件联动、类型安全的受限宿主 Action，以及完整的 QuickJS-WASM + Worker 沙箱执行。

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[在线 Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [快速上手](#快速上手) · [API](#api) · [SDK 指南](./docs/sdk.md) · [DeepSeek Harness](./apps/dsh)

[![用户先把振幅从 1.5 调到 2.6。频率和相位滑块随后出现，曲线保持新的振幅。](./docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**留意第一个滑块。** 在流式输出中途暂停，把振幅从 `1.5` 调到 `2.6`；继续生成后，即使模型随后写下 `const a = signal(1.5)`，曲线依然保留你修改的 `2.6`。[以 0.5× 速度在线体验](https://xiaoosi.github.io/intelligent-ui/#playground/waves)。

**更多在线示例** · [正弦曲线（`Mafs` + `KaTeX` + `Radix`）](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [月度营收（`Recharts`）](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [支付流程（`Mermaid`）](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [实时报价（`Host Action`）](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [京都预算（`Signal 联动`）](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [英语练习（`HTML` + `Signal`）](https://xiaoosi.github.io/intelligent-ui/#playground/quiz)

---

## 为什么选择 Intelligent UI？

现有的生成式 UI 方案往往在两个极端之间妥协：**HTML / `<iframe>` Artifacts** 要等整段代码吐完才能交互，而且割裂了宿主样式与组件库；**纯 JSON Schema 渲染**虽然可控，却很难表达本地实时联动，一调参数就要再请求模型或写死宿主逻辑。

Intelligent UI 专为**对话流里的 inline 交互块**设计：

| 能力维度                   | HTML / `<iframe>` Artifacts         | 纯 JSON Schema UI                | **Intelligent UI**                                                               |
| -------------------------- | ----------------------------------- | -------------------------------- | -------------------------------------------------------------------------------- |
| **桥接 React & CSS 生态**  | 独立 iframe，重复加载样式、割裂主题 | 可用宿主组件，但缺少本地脚本逻辑 | **直接在主线程渲染宿主 React 组件与 CSS**（Radix、Recharts、Tailwind、暗黑主题） |
| **边生成边交互**           | 必须等完整 HTML/JS 生成完毕         | 渐进展示，交互能力受限           | **`<script>` 到达前即可操作，且保留用户修改**                                    |
| **多组件实时联动**         | 临时拼装 DOM 脚本                   | 需二次请求模型或硬编码胶水逻辑   | **内置 `signal()` 与 `computed()`，零二次请求**                                  |
| **受限宿主能力（Action）** | 脆弱的 `postMessage` 桥接           | 仅限写死的静态回调               | **双向 Zod 校验的 `defineAction`（超时、`AbortSignal`、固定错误码）**            |
| **完整沙箱隔离**           | 浏览器 iframe 隔离                  | 无脚本运行时                     | **独立 Web Worker 中的 QuickJS-WASM，带严格资源配额**                            |

---

## 工作原理

模型只需流式输出极轻量的交互标记（HTML 标签、你注册的组件标签以及一小段响应式 `<script>`）。React 渲染、CSS 主题与宿主权限完全掌握在你的应用手中：

```mermaid
flowchart LR
  LLM["LLM Token 流<br/>HTML + 组件标签 + Script"] --> Compiler["增量编译器<br/>分片边界无关的 AST"]
  Compiler -->|"校验后的 Props 与事件"| React["主线程：你的 React &amp; CSS 生态<br/>Radix · Recharts · Mafs · Mermaid · Tailwind"]
  Compiler -->|"Signal、表达式与脚本"| Sandbox["Web Worker：QuickJS-WASM 沙箱<br/>16 MiB 堆 · 50 ms CPU · 零 DOM/网络"]
  React <-->|"强类型事件与细粒度更新"| Sandbox
  Sandbox <-->|"Zod 双向校验 · 超时 · AbortSignal"| Actions["受限宿主 Action<br/>报价 · 查询 · 内部 API"]
```

- **直接桥接现有 React & CSS 生态。** 用 `defineComponent` 注册任意现有组件（`Radix UI`、`shadcn/ui`、`Recharts`、`Mafs`、`KaTeX`、`Mermaid`、Tailwind 或你自己的 Design System），天然继承宿主主题、暗黑模式与字体，零重写成本。
- **还没生成完就能用。** 直接赋值回调（`v => a.value = v`、`() => answer.value = "goes"`）在 `<script>` 到达前即可生效并保留用户输入；数组属性支持逐条 `<item>` 流式喂给图表和列表。
- **本地响应式组件联动。** 用 `signal()` 和 `computed()` 把滑块、开关、图表和摘要实时串起来，所有交互都在本地完成，无需再次请求模型。
- **受限且类型安全的宿主 Action。** 用 `defineAction` 按需开放查价、查库等能力，输入输出双向经 Zod 校验，支持超时和 `AbortSignal`，不会泄露宿主异常堆栈。
- **完整的 QuickJS-WASM + Worker 沙箱。** 模型生成的表达式和脚本全部在隔离的 QuickJS 虚拟机中运行，无 DOM、无网络权限，并受内存、栈深、CPU 中断与补丁体积配额约束；纯静态内容不启动任何 Worker。

---

## 快速上手

日常接入只需 **4 个核心 API**：`defineComponent`、`defineAction`、`generatePrompt` 和 `<StreamRenderer />`。

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

### 1. 注册你的 React 组件并流式渲染

在任意 Vite React + TypeScript 项目中替换 `src/App.tsx` 并运行 `npm run dev`（无需 API Key）。先把滑块拖到 **4**，再点击 **接收剩余内容**，峰峰值会直接算出 **8**，完整保留你刚才的操作。

```tsx
import { useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

// 桥接任意 React 组件（Radix、Recharts、Tailwind 等）
const Range = defineComponent({
  name: 'Range',
  description: '数值滑块控件',
  props: {
    value: z.number(),
    onChange: event(z.number()),
  },
  component: ({ value, onChange }) => (
    <input
      type="range"
      min={1}
      max={5}
      aria-label="振幅"
      value={value}
      disabled={!onChange}
      onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
    />
  ),
});

const components = [Range];

// 模拟模型分两段流式输出的内容
const chunk1 = `
  <p>振幅：{a.value ?? 2}</p>
  <Range value={a.value ?? 2} onChange={v => a.value = v} />
`;
const chunk2 = `
  <script>
    const a = signal(2)
    const peakToPeak = computed(() => 2 * a.value)
  </script>
  <p>峰峰值：{peakToPeak.value}</p>
`;

export default function App() {
  const [done, setDone] = useState(false);
  return (
    <>
      <StreamRenderer
        components={components}
        content={done ? chunk1 + chunk2 : chunk1}
        streaming={!done}
      />
      <button disabled={done} onClick={() => setDone(true)}>
        接收剩余内容
      </button>
    </>
  );
}
```

### 2. 开放受限的宿主 Action

用 `defineAction` 暴露后端查询或业务能力，直接传给 `<StreamRenderer />` 即可。宿主会在调用处理函数前后用 Zod 做双向校验。

```tsx
import { defineAction, StreamRenderer } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';

const quote = defineAction({
  name: 'quote',
  description: '按席位数实时查询报价',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }, { abortSignal }) => {
    // 运行在可信宿主中——在此统一做鉴权、限流与二次确认
    return { total: seats * 12 };
  },
});

// 模型脚本中可调用：const res = await actions.quote({ seats: seats.value })
<StreamRenderer
  components={components}
  actions={[quote]}
  content={text}
  streaming={!done}
/>;
```

### 3. 逐条流式传入数组数据（`<item>`）

如果组件注册了类似 `rows: z.array(z.object({ label: z.string(), value: z.number() })).default([])` 的数组属性，模型可以用子标签逐条吐出数据——二月还没写完，图表就已经画出了一月：

```jsx
<Chart>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Chart>
```

### 4. 接入任意大模型

将同一份 `components` 和 `actions` 传给 `generatePrompt`，再把模型的增量文本流喂给 `<StreamRenderer />` 即可，不绑定任何模型厂商或传输协议：

```ts
import { generatePrompt } from '@xiaoosi/intelligent-ui';

export const systemInstructions = generatePrompt(components, actions);

export async function readReply(
  deltas: AsyncIterable<string>,
  onUpdate: (text: string, done: boolean) => void,
) {
  let text = '';
  for await (const delta of deltas) {
    text += delta;
    onUpdate(text, false);
  }
  onUpdate(text, true);
}
```

渲染 `<StreamRenderer key={replyId} content={text} streaming={!done} components={components} actions={actions} />`。同一条回复保持 `replyId` 不变，重新生成时换一个新值。

---

## API

核心主流程只需要记住下面 4 个接口：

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

声明受限宿主能力，沙箱脚本可通过 `await actions.<name>(input)` 调用。

```ts
const lookup = defineAction({
  name: 'lookup',
  input: z.strictObject({ id: z.string() }),
  output: z.object({ price: z.number() }),
  handler: async (input, { abortSignal, userId }) => ({ price: 99 }),
});
```

### `generatePrompt(components, actions?)`

根据注册的组件与 Action 生成系统提示词（包含标签契约、Zod Schema、事件参数、流式 `<item>` 写法和 Action 说明），纯本地函数，不发起任何网络请求。

### `<StreamRenderer />`

增量解析并渲染累计输出文本，自动管理沙箱与生命周期。

| 属性              | 类型                   | 说明                                                            |
| ----------------- | ---------------------- | --------------------------------------------------------------- |
| `content`         | `string`               | 截至当前的完整累计文本。                                        |
| `streaming`       | `boolean`              | 生成期间传 `true`，结束后为 `false`（默认 `false`）。           |
| `components`      | `Definition[]`         | 注册的 React 组件列表（可选，不传也可直接使用安全 HTML 子集）。 |
| `actions`         | `Action[]`             | 可选，暴露给沙箱 `actions.*` 的宿主 Action 列表。               |
| `onError`         | `(err: Error) => void` | 可选，编译、沙箱执行或组件渲染报错回调。                        |
| `userId`          | `string`               | 可选，透传给 Action `handler` 的用户标识。                      |
| `actionTimeoutMs` | `number`               | 单个 Action 的超时毫秒数（默认 `15000`）。                      |
| `maxWorkers`      | `number`               | 可选，限制整个 SDK 实例的并发 Worker 上限（默认不限制）。       |

### 模型输出语法速览

- **状态与计算值**：在 `<script>` 中使用 `const x = signal(2)` 与 `const y = computed(() => x.value * 3)`，通过 `.value` 读取。
- **声明前提前交互**：`{x.value ?? 2}`、`onChange={v => x.value = v}` 以及 `onClick={() => choice.value = "a"}` 在 `<script>` 到达前即可交互并保留状态。
- **调用宿主 Action**：在 `async function` 中使用 `try { const r = await actions.quote({ seats: x.value }) } catch { ... }`。

<details>
<summary><strong>进阶：跨多个 Markdown 分块共享状态（<code>createScope</code>）</strong></summary>

绝大多数场景只需要 `<StreamRenderer content={text} ... />`。只有当你希望**同一条 AI 回复中，被 Markdown 段落隔开的多个交互块共享同一份 Signal 状态**（例如第 1 块的滑块联动第 2 块的图表）时，才需要使用 `createScope`：

```tsx
const scope = createScope({ components, actions, onError });
scope.update({ blockId: 'controls', content: block1Text, streaming: true });
scope.update({ blockId: 'chart', content: block2Text, streaming: true });
// 回复结束时关闭所有块：
scope.finish();
// 视图卸载时释放 Worker：
scope.dispose();

// 在你的 Markdown 渲染器里按 blockId 分别挂载：
<StreamRenderer scope={scope} blockId="controls" />
<StreamRenderer scope={scope} blockId="chart" />
```

更多关于作用域、流式数据标签和诊断配额的细节见 [SDK 指南](./docs/sdk.md)。

</details>

---

## 完整示例：流式正弦曲线

<details>
<summary><strong>复制即跑的 React 代码（复现开头的正弦曲线 GIF）</strong></summary>

将以下模拟模型输出保存为 `src/wave.txt`：

```jsx
<p>虚线是 <strong>sin(x)</strong>。对比一下它和橙色曲线。</p>
<Wave amplitude={a.value ?? 1.5} frequency={b.value ?? 1} phase={c.value ?? 30} />

<p>拖动滑块，观察波峰的高度、间距和水平位置如何变化。</p>
<Range label="振幅" min={0} max={3} step={0.1}
  value={a.value ?? 1.5} onChange={v => a.value = v} />
<Range label="频率" min={0.5} max={4} step={0.1}
  value={b.value ?? 1} onChange={v => b.value = v} />
<Range label="相位 (°)" min={-180} max={180} step={5}
  value={c.value ?? 30} onChange={v => c.value = v} />

<script>
  const a = signal(1.5)
  const b = signal(1)
  const c = signal(30)
</script>
```

用下面的代码替换 `src/App.tsx`（[官网 Playground 版本](./apps/website/src/Wave.tsx) 桥接了 `Mafs` 和 `KaTeX`）：

```tsx
import { useEffect, useState } from 'react';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';
import { z } from 'zod';
import text from './wave.txt?raw';

const Wave = defineComponent({
  name: 'Wave',
  props: { amplitude: z.number(), frequency: z.number(), phase: z.number() },
  component: ({ amplitude, frequency, phase }) => {
    function plot(a: number, b: number, degrees: number) {
      return Array.from({ length: 601 }, (_, i) => {
        const x = (i - 300) / 50;
        const y = a * Math.sin(b * x + (degrees * Math.PI) / 180);
        return [i, 100 - y * 30].join(',');
      }).join(' ');
    }
    return (
      <svg
        viewBox="0 0 600 200"
        width="100%"
        fill="none"
        aria-label="正弦曲线对比"
      >
        <polyline points={plot(1, 1, 0)} stroke="gray" strokeDasharray="4 3" />
        <polyline
          points={plot(amplitude, frequency, phase)}
          stroke="#d84820"
          strokeWidth="3"
        />
      </svg>
    );
  },
});

const Range = defineComponent({
  name: 'Range',
  props: {
    label: z.string(),
    min: z.number(),
    max: z.number(),
    step: z.number(),
    value: z.number(),
    onChange: event(z.number()),
  },
  component: ({ label, onChange, ...props }) => (
    <label style={{ display: 'block' }}>
      {label}
      <input
        type="range"
        {...props}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
      {props.value}
    </label>
  ),
});

const components = [Wave, Range];

export default function App() {
  const [end, setEnd] = useState(0);
  useEffect(() => {
    let cursor = 0;
    const timer = setInterval(() => {
      cursor = Math.min(text.length, cursor + 6);
      setEnd(cursor);
      if (cursor === text.length) clearInterval(timer);
    }, 60);
    return () => clearInterval(timer);
  }, []);
  return (
    <StreamRenderer
      content={text.slice(0, end)}
      streaming={end < text.length}
      components={components}
    />
  );
}
```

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
