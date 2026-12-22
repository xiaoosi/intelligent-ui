import { ActionsDemo } from './actions';
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { z } from 'zod';
import {
  createScope,
  defineComponent,
  event,
  StreamRenderer,
} from '../dist/index.js';
import './style.css';
import { chart, chartControls, chartData } from './chart';
const charts = new URLSearchParams(location.search).has('chart');

const controls = charts
  ? chartControls
  : `<section>
  <h2>成本下降，利润会增加多少？</h2>
  <p>月收入 $86,000，当前成本 $31,000。</p>
  <Slider min={0} max={50}
    value={cut.value ?? 0}
    onChange={v => cut.value = v} />
  <strong>成本降幅 {cut.value ?? 0}%</strong>
</section>`;
const results = charts
  ? chartData
  : `<script>
  const cut = signal(0)
  function profitAfterCut(rate) {
    return 86000 - 31000 * (1 - rate / 100)
  }
  const profit = computed(() =>
    profitAfterCut(cut.value))
  function reset() { cut.value = 0 }
</script>
<MetricCard value={profit.value} />
<button onClick={reset}>重置降幅</button>`;
const components = [
  chart,
  defineComponent({
    name: 'Slider',
    props: {
      min: z.number(),
      max: z.number(),
      value: z.number(),
      onChange: event(z.number()),
    },
    component: ({ min, max, value, onChange }) => (
      <input
        aria-label="成本降幅"
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
    ),
  }),
  defineComponent({
    name: 'MetricCard',
    props: { value: z.number() },
    component: ({ value }) => (
      <article>
        预计月利润
        <output>
          {value.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0,
          })}
        </output>
      </article>
    ),
  }),
];
function Demo() {
  const [scope] = useState(() => createScope());
  const [source, setSource] = useState('');
  const [step, setStep] = useState(0);
  useEffect(() => () => scope.dispose(), [scope]);
  useEffect(() => {
    if (step !== 0 && step !== 2) return;
    const first = step === 0;
    const code = first ? controls : results;
    let length = 0;
    const timer = setInterval(() => {
      length += charts && !first && length > code.indexOf('<series>') ? 2 : 5;
      const content = code.slice(0, length);
      const streaming = length < code.length;
      scope.update({
        blockId: first ? 'controls' : 'results',
        content,
        streaming,
      });
      setSource((first ? '' : controls + '\n') + content);
      if (!streaming) {
        clearInterval(timer);
        if (!first) scope.finish();
        setStep(step + 1);
      }
    }, 22);
    return () => clearInterval(timer);
  }, [scope, step]);
  return (
    <main>
      <header>
        <b>✳ Intelligent UI</b>
        <a href="?actions">宿主调用 ↗</a>
        <a href={charts ? '?profit' : '?chart'}>
          {charts ? '利润计算器' : '流式折线图'} ↗
        </a>
      </header>
      <h1>边生成，边交互。</h1>
      <div className="grid">
        <div className="preview">
          <label>实时预览</label>
          {
            [
              '正在生成控件…',
              '先拖动滑块，再继续生成。',
              charts ? '拖动滑块，观察蓝线如何逐点增长。' : '正在接收脚本…',
              charts
                ? '生成完成，调节增长率可更新整条蓝线。'
                : '生成完成，拖动滑块查看利润变化。',
            ][step]
          }
          <StreamRenderer
            scope={scope}
            blockId="controls"
            components={components}
          />
          {step === 1 && (
            <button className="primary" onClick={() => setStep(2)}>
              继续生成 →
            </button>
          )}
          <StreamRenderer
            scope={scope}
            blockId="results"
            components={components}
          />
          {step === 3 && (
            <button onClick={() => location.reload()}>重新演示</button>
          )}
        </div>
        <div className="code">
          <label>模型输出</label> <small>JSX + SCRIPT</small>
          <pre
            ref={(el) => {
              if (el) el.scrollTop = el.scrollHeight;
            }}
          >
            {source
              .split(
                /(<\/?\w+|\b(?:const|function|return|signal|computed)\b|\d+|\b\w+(?==))/g,
              )
              .map((s, i) =>
                i % 2 ? (
                  <span
                    className={
                      s.startsWith('<') ? 'tag' : /^\d/.test(s) ? 'num' : 'kw'
                    }
                    key={i}
                  >
                    {s}
                  </span>
                ) : (
                  s
                ),
              )}
          </pre>
        </div>
      </div>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(
  location.search === '?actions' ? <ActionsDemo /> : <Demo />,
);
