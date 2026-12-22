# Intelligent UI

[English](./README.md) · **简体中文**

**AI 还在生成回答，用户就能操作里面的 React 组件。**

[试试正弦曲线](https://xiaoosi.github.io/intelligent-ui/#playground/waves) · [全部示例](https://xiaoosi.github.io/intelligent-ui/#examples) · [SDK 指南（英文）](./docs/sdk.md) · [npm](https://www.npmjs.com/package/@xiaoosi/intelligent-ui)

[![用户先把振幅从 1.5 调到 2.6。频率和相位滑块随后出现，曲线保持新的振幅。](./docs/media/sine-wave.gif)](https://xiaoosi.github.io/intelligent-ui/#playground/waves)

> 打开 [Playground](https://xiaoosi.github.io/intelligent-ui/#playground/waves)，选择 **0.5×**，点击 **Replay**。第一个滑块 **Amplitude** 出现后，点击 **Pause**，把振幅调到 2.6，再点击 **Resume**。即使模型随后写下 `signal(1.5)`，振幅也会保持在 2.6。

## 模型输出什么？

应用提供 React 组件，模型负责把组件插入 HTML 段落，再用 Signal 把控件和图表连起来。上面的正弦曲线示例可以简化成这样。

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

1. **先画曲线。** 在 `a`、`b`、`c` 声明之前，图表就能用 `??` 右侧的默认值画出第一条曲线。
2. **滑块就绪后，用户可以立即调节。** `v => a.value = v` 直接把新值写入 `a`。图表读取同一个值，曲线随之变化。
3. **脚本到达后，保留用户的选择。** `signal(1.5)` 会保留用户已经写入的 2.6。若事件绑定的是具名函数，则要等定义它的脚本执行后才能调用。

## 接入 React

```sh
npm install @xiaoosi/intelligent-ui@alpha zod@^4
```

需要 React 18.2 或 19，构建工具需支持模块化 Worker 和 WebAssembly。

每次收到新内容，都把**从开头到当前的完整文本**传给 `content`。同一条回复始终使用同一个渲染器实例。回复结束时将 `done` 设为 `true`，新回复使用新的 `key`。

```tsx
import { StreamRenderer, type Definition } from '@xiaoosi/intelligent-ui';

type ReplyProps = {
  text: string;
  done: boolean;
  components: Definition[];
};

export function Reply({ text, done, components }: ReplyProps) {
  return (
    <StreamRenderer content={text} streaming={!done} components={components} />
  );
}
```

<details>
<summary><strong>在本地跑起来</strong> · 用 SVG 和原生滑块实现正弦曲线的完整 React 示例</summary>

在 Vite 的 React + TypeScript 项目中安装上面的依赖，把「模型输出什么？」中的整段代码保存为 `src/wave.txt`。用下面的代码替换 `src/App.tsx`，然后运行 `npm run dev`。这个示例在本地模拟流式输出，无需模型 API 密钥。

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

[官网示例](./apps/website/src/Wave.tsx) 使用 Mafs 绘制曲线、KaTeX 排版公式，还加上了单位标注和双栏布局。

</details>

## 接入真实模型

把传给渲染器的同一份组件列表交给 `generatePrompt(components)`。它会生成一段提示词，告诉模型有哪些标签可用、每个属性接受什么值、事件回调会收到哪些参数。把这段提示词加入模型指令，再将每次收到的文本片段追加到当前回复中。

模型可以使用支持的 HTML 标签、已注册的组件和 JavaScript 表达式。可以用 `.map()` 计算传给组件的数据，但回调里不能返回 JSX。

| 场景                             | 示例                                                                    | 实现方式                                                               |
| -------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 数据逐行到达，图表随之更新       | [月度营收](https://xiaoosi.github.io/intelligent-ui/#playground/sales)  | 用 `<item>` 表示每行数据。连续通过校验的行会逐步传给图表。             |
| 流程图一条线一条线地画出来       | [支付流程](https://xiaoosi.github.io/intelligent-ui/#playground/system) | 每收到一条完整连线，注册的 React 组件就用 Mermaid 重绘流程图。         |
| 选好配置后查询报价               | [商品报价](https://xiaoosi.github.io/intelligent-ui/#playground/shop)   | 用 `defineAction` 定义查询能力，再注册到指定作用域。示例使用模拟价格。 |
| 在 Markdown 段落之间插入交互组件 | [DeepSeek Harness 插件](./apps/dsh)                                     | 宿主负责解析 Markdown，把标记为 `intelligent-ui` 的代码块交给渲染器。  |

## 运行机制与安全边界

React 在应用里渲染界面。模型生成的表达式、回调和脚本由独立 Worker 中的 QuickJS 执行。同一条回复里的多个 UI 块可以共用 `createScope()` 创建的作用域，共享 Signal。回复卸载时调用 `scope.dispose()` 释放资源。

**当前为 Alpha 版，适用于输入可控的场景。** SDK 不隔离 CSS。脚本可以在用户没有点击按钮的情况下调用已注册的 Action。请在宿主应用中校验权限，并对敏感操作要求用户确认。流式解析规则、资源限制和更多示例见 [SDK 指南（英文）](./docs/sdk.md)。

## 本地开发

使用 Node.js 22 或更高版本和 pnpm。在仓库根目录运行 `pnpm install --frozen-lockfile` 安装依赖。

| 命令            | 用途                                       |
| --------------- | ------------------------------------------ |
| `pnpm dev`      | 启动官网和 Playground                      |
| `pnpm dev:demo` | 运行 SDK 示例                              |
| `pnpm check`    | 检查格式、构建项目、执行类型检查和单元测试 |
