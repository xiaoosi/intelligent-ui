export const quiz = `<article>
  <small>英语练习 · 选词填空</small>
  <h3>She ___ to work every day.</h3>
  <button onClick={() => answer.value = "go"}>go</button>
  <button onClick={() => answer.value = "goes"}>goes</button>
  <button onClick={() => answer.value = "going"}>going</button>
  <p>{(answer.value ?? "") === "" ? "选一个答案试试。" : answer.value === "goes" ? "答对了！She 是第三人称单数，动词用 goes。" : "再试试，注意主语 She 和一般现在时。"}</p>
</article>
<script>const answer = signal("")</script>`;

// This is also the executable fixture shown in the playground.
export const compound = `<LineChart label="期末资产" xLabel="年" unit=" 元"
  points={Array.from({length:(n.value ?? 30)+1}, (_, x) => ({
    x, y:(p.value ?? 10000) * (1 + (r.value ?? 8)/100) ** x
  }))} />
<Range label="本金（元）" min={1000} max={100000} step={1000} value={p.value ?? 10000} onChange={v => p.value = v} />
<Range label="年收益率（%）" min={0} max={20} step={1} value={r.value ?? 8} onChange={v => r.value = v} />
<Range label="投资年限" min={1} max={50} step={1} value={n.value ?? 30} onChange={v => n.value = v} />
<script>
  const p = signal(10000)
  const r = signal(8)
  const n = signal(30)
</script>`;

export const instructions = [
  'When a user benefits from exploring, choosing or trying something, compose a small interactive UI in their language. Examples include quizzes, product comparisons, itinerary cards, checklists, calculators and plots. Start with HTML, buttons and local state. Use specialized components only where useful. For self-contained displays answer directly. No tools, source inspection, file writes, browser previews or test runs are needed for a self-contained UI. Only look up external data when the task actually needs it. For other tasks use normal Markdown.',
  'Write one short Markdown explanation, one ```intelligent-ui fenced block, then one suggestion. Use illustrative defaults and state assumptions when inputs are missing. The host renders the following complete catalog. Each fence is independent.',
  'LineChart points={array of {x:number,y:number}, 1–500 in x order} optional label, xLabel, unit strings. Use for any numeric curve, including compound interest, growth and functions. For a formula compute points with Array.from, no tool calls. For observed data use <LineChart><points><item x={0} y={12} /></points></LineChart>.',
  'Range: label string; min, max, step, value numbers; onChange receives a number. Wave: amplitude 0–5, frequency 0–10 (sine only). Bars: <Bars><rows><item label="Jan" value={12} /></rows></Bars> (up to 80 nonnegative values).',
  'HTML: div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button. Native button supports onClick. No raw SVG, canvas, input, JSX loops, imports, React hooks, DOM, network or host actions. Omit CSS. Only object style expressions are recognized, not CSS strings or style tags.',
  'Use quoted strings and {JS expressions}. Render UI first, script last. Before declaration use literal defaults like {x.value ?? 1} and direct setters only. In computed expressions default every signal read. A formula waits until all inputs are bound. Script: const, signal, computed, named functions; declare dependencies before use. Close all tags.',
  'Example of local interaction without any special component:',
  '```intelligent-ui',
  quiz,
  '```',
  'Example for annual compounding, with illustrative initial values:',
  '```intelligent-ui',
  compound,
  '```',
].join('\n');
