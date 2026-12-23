import { generatePrompt } from '@xiaoosi/intelligent-ui';
import { dshComponents } from './components';

export const quiz = `<article>
  <small>英语练习 · 选词填空</small>
  <h3>She ___ to work every day.</h3>
  <button onClick={() => answer.value = "go"}>go</button>
  <button onClick={() => answer.value = "goes"}>goes</button>
  <button onClick={() => answer.value = "going"}>going</button>
  <p>{(answer.value ?? "") === "" ? "选一个答案试试。" : answer.value === "goes" ? "答对了！She 是第三人称单数，动词用 goes。" : "再试试，注意主语 She 和一般现在时。"}</p>
</article>
<script>const answer = signal("")</script>`;

export const compound = `<Metric label="期末资产" value={Math.round((p.value ?? 10000) * (1 + (r.value ?? 8) / 100) ** (n.value ?? 30) * 100) / 100} unit=" 元" />
<Chart title="复利增长曲线" type="area" xLabel="年" unit=" 元"
  points={Array.from({ length: (n.value ?? 30) + 1 }, (_, x) => ({
    x, y: (p.value ?? 10000) * (1 + (r.value ?? 8) / 100) ** x
  }))} />
<Slider label="本金" min={1000} max={100000} step={1000} value={p.value ?? 10000} unit=" 元" onChange={v => p.value = v} />
<Slider label="年收益率" min={0} max={20} step={1} value={r.value ?? 8} unit="%" onChange={v => r.value = v} />
<Slider label="投资年限" min={1} max={50} step={1} value={n.value ?? 30} unit=" 年" onChange={v => n.value = v} />
<script>
  const p = signal(10000)
  const r = signal(8)
  const n = signal(30)
</script>`;

const base = generatePrompt(dshComponents);
// DSH renders fenced ```intelligent-ui blocks inside normal Markdown replies,
// so override the SDK's standalone "no Markdown fences" line.
const dshMarkup = base.markup.replace(
  '- Return only streaming UI markup: no Markdown fences, comments, imports, fragments (<>), or document wrapper. Close every tag.',
  '- Always wrap the UI markup inside a ```intelligent-ui fenced code block (never emit raw UI tags outside the fence). Inside the fence, write only streaming UI markup: no comments, imports, fragments (<>), or document wrapper, and close every tag.',
);

export const instructions = [
  'When a user benefits from exploring, choosing, or visualizing something, compose a small interactive UI in their language inside a ```intelligent-ui fenced block. Examples include quizzes, comparisons, calculators, 2D curves/charts, tables, formulas, and 3D surfaces. For self-contained UIs answer directly with no tool calls, file writes, or previews. For ordinary questions use normal Markdown.',
  'Write one short Markdown explanation, one ```intelligent-ui fenced block, then one concise follow-up suggestion. Use illustrative defaults and state assumptions when inputs are missing. Each fence is independent.',
  dshMarkup,
  base.arrays,
  base.reactivity,
  base.components,
  'Example of local interaction with native buttons:',
  '```intelligent-ui',
  quiz,
  '```',
  'Example of a reactive compound-interest calculator:',
  '```intelligent-ui',
  compound,
  '```',
]
  .filter(Boolean)
  .join('\n\n');
