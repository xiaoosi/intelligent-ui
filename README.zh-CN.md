# Intelligent UI

[English](./README.md) · **简体中文**

**让 AI 边回答，用户边操作。** 在同一条回复里混排 HTML 和你自己的 React 组件。用户可以先选行程、答题或调参数，模型继续输出时保留用户的选择。

[![npm](https://img.shields.io/npm/v/%40xiaoosi%2Fintelligent-ui/alpha?label=npm%20alpha)](https://www.npmjs.com/package/@xiaoosi/intelligent-ui) [![CI](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xiaoosi/intelligent-ui/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/xiaoosi/intelligent-ui/blob/main/LICENSE)

[在线体验](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [快速上手](#快速上手) · [API](#api) · [SDK 指南](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md) · [DeepSeek Harness](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)

[![用户先把振幅从 1.5 调到 2.6。频率和相位滑块随后出现，曲线保持新的振幅。](./docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

**留意第一个滑块。** 暂停生成，把振幅从 1.5 调到 2.6。继续生成后，即使模型写下 `const a = signal(1.5)`，曲线也保留用户选的 2.6。[打开示例](https://xiaoosi.github.io/intelligent-ui/#playground/waves)，选择 0.5×，点击 Replay 即可复现。

**换个场景试试** [答一道英语题](https://xiaoosi.github.io/intelligent-ui/#playground/quiz) · [选一台电脑](https://xiaoosi.github.io/intelligent-ui/#playground/shop) · [规划京都行程](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [调整复利假设](https://xiaoosi.github.io/intelligent-ui/#playground/compound)

应用用 `defineComponent` 注册组件，用 `generatePrompt` 告诉模型可用的属性和事件，再把逐步增长的 UI 文本交给 `StreamRenderer`。模型只写标签和交互逻辑，React 组件由你的应用提供。Markdown 分块由聊天应用负责。

## 为什么用 Intelligent UI？

- **一条回复里混排文字和组件。** HTML 解释、React 图表和操作控件按阅读顺序出现。渲染器只解析新追加的文本，更新已经挂载的组件。
- **还没生成完就能用。** 用字面量默认值提前绘图，滑块可以在 Signal 声明前写入。表格和图表每收到一条通过校验的 `<item>` 就能更新。
- **复用现有 React 组件。** 用同一份 Zod 定义校验属性和事件参数，并为模型生成可用组件的说明。
- **交互在本地完成。** 拖动滑块，Signal 和计算值联动更新，无需再次请求模型。同一作用域内的多个 UI 块还能共享状态。
- **显式开放宿主能力。** 表达式和脚本在 Worker 中的 QuickJS 里执行。查询报价等能力由应用通过带输入、输出校验的 Action 提供。

## 快速上手

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

在 Vite 的 React + TypeScript 项目中，用下面的代码替换 `src/App.tsx`，运行 `npm run dev`。先把振幅调到 **4**，再点 **接收剩余内容**。第二段到达后，峰峰值应该是 **8**。这个示例无需模型密钥。

```tsx
import { useState } from 'react';
import { z } from 'zod';
import {
  defineComponent,
  event,
  StreamRenderer,
} from '@xiaoosi/intelligent-ui';

const Range = defineComponent({
  name: 'Range',
  props: { value: z.number(), onChange: event(z.number()) },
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
const first = `<p>振幅：{a.value ?? 2}</p>
<Range value={a.value ?? 2} onChange={v => a.value = v} />`;
const last = `<script>
  const a = signal(2)
  const height = computed(() => 2 * a.value)
</script>
<p>峰峰值：{height.value}</p>`;

export default function App() {
  const [done, setDone] = useState(false);
  return (
    <>
      <StreamRenderer
        components={components}
        content={done ? first + last : first}
        streaming={!done}
      />
      <button disabled={done} onClick={() => setDone(true)}>
        接收剩余内容
      </button>
    </>
  );
}
```

`first` 和 `last` 模拟模型输出的两段文本，其余都是宿主 React 代码。滑块传递的是数字，模型无需处理 DOM 事件。声明前只有 `v => a.value = v` 这样的直接赋值能提前生效。具名回调要等脚本执行后才能调用。

### 接入真实模型

提示词和渲染器共用同一份组件列表。把 `instructions` 放进模型指令，再把模型返回的文本增量流传给 `readReply`。模型和传输协议由应用选择。

```ts
import { generatePrompt } from '@xiaoosi/intelligent-ui';

export const instructions = generatePrompt(components);

export async function readReply(
  deltas: AsyncIterable<string>,
  render: (text: string, done: boolean) => void,
) {
  let text = '';
  for await (const delta of deltas) {
    text += delta;
    render(text, false);
  }
  render(text, true);
}
```

每次更新时渲染 `<StreamRenderer key={replyId} content={text} streaming={!done} components={components} />`。同一条回复保持 `replyId` 不变，重新生成时换一个新值。

## API

### 注册组件与渲染

| API                                                         | 参数与行为                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `defineComponent({ name, description?, props, component })` | 返回组件定义 `Definition`。标签名用大写字母开头，`props` 中每个字段用 Zod 或事件声明。React 组件接收校验后的属性。                               |
| `event(...schemas)`                                         | 按位置声明回调参数。`event(z.number())` 接收一个数字，`event()` 不接收参数。回调就绪前为 `undefined`，此时应禁用控件。                           |
| `generatePrompt(components, actions?)`                      | 返回描述标签、数据结构、事件参数和 Action 的提示词。它本身不发起模型请求。                                                                       |
| `<StreamRenderer content={text} streaming={!done} />`       | 单块模式。`content` 是**截至当前的完整文本**。生成期间设置 `streaming={true}`，结束时设为默认值 `false`。`components` 和 `onError(error)` 可选。 |
| `<StreamRenderer scope={scope} blockId="price" />`          | 作用域模式。按 `blockId` 读取指定块，通过 `scope.update` 输入内容，不再传 `content`。                                                            |

### 给组件逐条传入数据

假设图表注册了 `rows: z.array(z.object({ label: z.string(), value: z.number() })).default([])`，可以把属性名写成子标签。

```jsx
<Chart>
  <rows>
    <item label="Jan" value={12} />
    <item label="Feb" value={18} />
  </rows>
</Chart>
```

二月的数据还没写完，图表就能显示一月。渲染器按顺序交付数据，遇到未通过校验的项会停在它之前。已有完整数据时，可以写 `rows={data.value.map(normalize)}`，一次计算整个数组。

### 跨块共享状态与宿主调用

| API                                                                      | 使用时机                                                                                                        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `createScope({ components, actions, onError, userId, actionTimeoutMs })` | 每条回复创建一个作用域，配置项均可选。同一作用域内的块共享声明。Action 默认超时为 15 秒。                       |
| `scope.update({ blockId, content, streaming })`                          | 按固定的 `blockId` 传入累计文本。`streaming: false` 表示该块结束。改写已接收的内容需要新的作用域。              |
| `scope.finish()`                                                         | 整条回复结束时关闭所有未完成的块。已渲染的控件可以继续交互。                                                    |
| `scope.dispose()`                                                        | 视图卸载时终止 Worker，并向待处理的 Action 发送取消信号。                                                       |
| `defineAction({ name, input, output, handler })`                         | 把返回的 Action 注册到作用域。`handler(input, { abortSignal, userId })` 在宿主中运行，输入和输出均由 Zod 校验。 |

**在模型输出中**，用 `signal(initial)` 声明可写状态，`computed(() => …)` 声明计算值，用 `.value` 读取。界面可以先绑定、后声明。脚本内部的依赖必须先声明再使用。

<details>
<summary><strong>示例：在第一个块里调整席位数，在第二个块里查询报价</strong></summary>

把下面的代码追加到快速上手的 `App.tsx` 末尾。示例在本地按每个席位 12 美元计算报价。每个块挂载一个渲染器，整条回复卸载时释放作用域。

```tsx
import { useEffect } from 'react';
import { createScope, defineAction } from '@xiaoosi/intelligent-ui';

const quote = defineAction({
  name: 'quote',
  input: z.strictObject({ seats: z.number().int().min(1).max(50) }),
  output: z.object({ total: z.number() }),
  handler: async ({ seats }) => ({ total: seats * 12 }),
});

export function startReply() {
  const actions = [quote];
  const scope = createScope({ components, actions, onError: console.error });

  scope.update({
    blockId: 'controls',
    content:
      '<Range value={seats.value ?? 2} onChange={v => seats.value = v} />',
    streaming: false,
  });
  scope.update({
    blockId: 'price',
    content: `<p>Seats: {seats.value ?? 2}</p>
      <button onClick={refresh}>Get quote</button>
      <p>{result.value ?? ""}</p>
      <script>
        const seats = signal(2)
        const result = signal("")
        async function refresh() {
          const count = seats.value
          try {
            const q = await actions.quote({ seats: count })
            result.value = count + " seats: $" + q.total
          } catch { result.value = "Quote unavailable" }
        }
      </script>`,
    streaming: false,
  });
  scope.finish();
  return { scope };
}

export function QuoteReply() {
  const [reply, setReply] = useState<ReturnType<typeof startReply>>();
  useEffect(() => {
    const current = startReply();
    setReply(current);
    return () => current.scope.dispose();
  }, []);
  if (!reply) return null;
  return (
    <>
      <StreamRenderer scope={reply.scope} blockId="controls" />
      <StreamRenderer scope={reply.scope} blockId="price" />
    </>
  );
}
```

把 `<App />` 换成 `<QuoteReply />` 即可试用。`refresh` 在 QuickJS 中运行，调用 `actions.quote` 时，宿主会先校验参数，再调用处理函数。接入真实模型时，给 `generatePrompt(components, actions)` 和 `createScope({ components, actions })` 传入同一份 Action 列表。

</details>

## 示例

[月度营收](https://xiaoosi.github.io/intelligent-ui/#playground/sales) · [Mermaid 支付流程](https://xiaoosi.github.io/intelligent-ui/#playground/system) · [复利曲线](https://xiaoosi.github.io/intelligent-ui/#playground/invest) · [旅行预算](https://xiaoosi.github.io/intelligent-ui/#playground/trip) · [模拟报价](https://xiaoosi.github.io/intelligent-ui/#playground/shop)

<details>
<summary><strong>复现开头的正弦曲线</strong> · 模型输出与完整 React 代码</summary>

将下面的模型输出保存为 `src/wave.txt`。HTML 段落、组件标签和末尾的脚本来自同一条流。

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

用下面的代码替换 `src/App.tsx`。本地示例使用 SVG 和原生滑块。[官网版本](https://github.com/xiaoosi/intelligent-ui/blob/main/apps/website/src/Wave.tsx) 使用 Mafs 和 KaTeX。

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

## DeepSeek Harness

[英语练习](https://xiaoosi.github.io/intelligent-ui/#playground/quiz)只用了 HTML、按钮和 Signal。[复利曲线](https://xiaoosi.github.io/intelligent-ui/#playground/compound)组合了 `LineChart` 和 `Range`。两个示例都复用插件的组件和模型指令，点 **Prompt** 即可查看。官网其他示例使用另一组 React 组件。要接入自己的业务组件，请使用上面的 React SDK。

[npm 安装包](https://www.npmjs.com/package/@xiaoosi/dsh-intelligent-ui) · 已在 DeepSeek Harness Web `0.3.0-rc.4` 验证。

使用 [DSH Web 插件](https://github.com/xiaoosi/intelligent-ui/tree/main/apps/dsh)，可在 Markdown 段落间渲染 `intelligent-ui` 代码块。安装后重启 Web 服务，使用 Standard 模式。插件为每个代码块创建独立作用域。

```sh
dsh plugin --profile web add @xiaoosi/dsh-intelligent-ui@alpha
```

## 运行环境与限制

需要 React 18.2 或 19，以及支持模块化 Worker 和 WebAssembly 的环境。React 在主线程渲染，模型代码在 QuickJS 中运行。语法支持部分 HTML 标签、注册组件及 JavaScript 表达式。可以用 `.map()` 计算属性值，不能在回调中返回 JSX。

**Alpha 版，适用于输入可控的场景。** SDK 不隔离 CSS。脚本可以在用户没有点击按钮时调用已注册的 Action。请在宿主中校验权限，并对敏感操作要求确认。详见[资源限制与诊断](https://github.com/xiaoosi/intelligent-ui/blob/main/docs/sdk.md#limits-and-diagnostics)。

## 本地开发

使用 Node.js 22+ 和 pnpm，运行 `pnpm install --frozen-lockfile` 安装依赖。`pnpm dev` 启动官网和 Playground，`pnpm dev:demo` 运行 SDK 示例，`pnpm check` 检查格式、构建、类型和单元测试。
