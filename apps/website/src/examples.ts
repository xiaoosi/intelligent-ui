import { ListChecks } from 'lucide-react';
import { quiz, compound } from '../../dsh/src/prompt';
import {
  TrendingUp,
  ChartNoAxesCombined,
  Waypoints,
  ChartSpline,
  Plane,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';
const range = (
  label: string,
  name: string,
  min: number,
  max: number,
  value: number,
  step = 1,
  unit = '',
) => `<Range label="${label}" min={${min}} max={${max}} step={${step}} unit="${unit}"
    value={${name}.value ?? ${value}}
    onChange={v => ${name}.value = v} />`;
const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const travel = [
  'Tea ceremony',
  'Bamboo forest tour',
  'Market food walk',
  'Ceramics class',
];
const products = ['Studio 13', 'Studio 14 Pro', 'Studio 16 Max'];
export const examples = [
  {
    id: 'invest',
    stack: ['Radix Slider', 'SVG chart', 'CSS theme', 'Signals'],
    label: 'Investing',
    icon: TrendingUp,
    question: 'How much could I save by investing $500 a month?',
    source: `<p class="answer">Over <strong>30 years</strong>, compound interest can outgrow your contributions. The dashed line tracks deposits alone.</p>
<div class="scenario">
<div class="visual">
<Portfolio payment={payment.value ?? 500} rate={rate.value ?? 8} years={years.value ?? 30} />
</div>
<div class="controls">
<p>Try a smaller monthly deposit or a longer time horizon.</p>
${range('Monthly investment', 'payment', 50, 2000, 500, 50, '$')}
${range('Annual return', 'rate', 0, 15, 8, 0.5, '%')}
${range('Time horizon', 'years', 1, 40, 30, 1, 'yrs')}
</div>
</div>
<script>
  const payment = signal(500)
  const rate = signal(8)
  const years = signal(30)
</script>`,
  },
  {
    id: 'waves',
    stack: ['Mafs', 'KaTeX', 'Radix Slider', 'CSS theme'],
    label: 'Sine wave',
    icon: ChartSpline,
    question: 'How do amplitude, frequency and phase change a sine wave?',
    source: `<p class="answer">The dashed curve is <strong>sin(x)</strong>. Compare its peaks and zero crossings with the orange curve.</p>
<div class="scenario">
<div class="visual">
<Wave amplitude={a.value ?? 1.5} frequency={b.value ?? 1} phase={c.value ?? 30} />
</div>
<div class="controls">
<p>Change amplitude for height, frequency for spacing, or phase for a horizontal shift.</p>
${range('Amplitude', 'a', 0, 3, 1.5, 0.1)}
${range('Frequency', 'b', 0.5, 4, 1, 0.1)}
${range('Phase', 'c', -180, 180, 30, 5, '°')}
</div>
</div>
<script>
  const a = signal(1.5)
  const b = signal(1)
  const c = signal(30)
</script>`,
  },
  {
    id: 'sales',
    stack: ['Recharts', 'Radix ToggleGroup', '<item> streaming', 'CSS theme'],
    label: 'Analytics',
    icon: ChartNoAxesCombined,
    question: 'Compare monthly revenue across our three regions.',
    source: `<p class="answer"><strong>December</strong> leads in all three regions. Notice the dip in November just before the year-end peak.</p>
<div class="scenario">
<div class="visual">
<Revenue>
  <rows>
${months
  .map((m, i) => {
    const amount = [32, 43, 39, 52, 64, 62, 76, 67, 84, 88, 76, 99][i]! * 1000;
    return (
      '    <item name="' +
      m +
      '" amount={Math.round(' +
      amount +
      ' * factors[region.value]) ?? ' +
      amount +
      '} />'
    );
  })
  .join('\n')}
  </rows>
</Revenue>
</div>
<div class="controls">
<p>Choose a region to compare its monthly sales and annual total.</p>
<Choice labels={["North America","Europe","Asia"]} value={region.value ?? 0}
  onChange={v => region.value = v} />
</div>
</div>
<script>
  const region = signal(0)
  const factors = [1, 0.78, 1.32]
</script>`,
  },
  {
    id: 'system',
    stack: ['Mermaid', 'Radix ToggleGroup', '<item> streaming'],
    label: 'Architecture',
    icon: Waypoints,
    question: 'Show me how an online payment moves through a system.',
    source: `<p class="answer">After <strong>authorization</strong>, the service records the charge and queues a receipt.</p>
<div class="scenario">
<div class="visual">
<Diagram view={view.value ?? 0}>
  <lines>
    <item flow={"A([Checkout]) --> B[Gateway]"} sequence={"Customer->>Gateway: Checkout"} />
    <item flow={"B --> C[Payments]"} sequence={"Gateway->>Payments: Authorize"} />
    <item flow={"C --> D[(Ledger)]"} sequence={"Payments->>Ledger: Record charge"} />
    <item flow={"C --> E[Queue]"} sequence={"Payments->>Queue: Send receipt"} />
    <item flow={"E --> F[Receipt]"} sequence={"Queue-->>Customer: Receipt"} />
  </lines>
</Diagram>
</div>
<div class="controls">
<p>Switch to the sequence diagram to see who sends each message.</p>
<Choice labels={["Payment flow","Sequence diagram"]} value={view.value ?? 0}
  onChange={v => view.value = v} />
</div>
</div>
<script>
  const view = signal(0)
</script>`,
  },
  {
    id: 'trip',
    stack: ['Radix Switch', 'Radix Slider', 'computed()', 'CSS theme'],
    label: 'Travel',
    icon: Plane,
    question: 'Can I plan a three-day trip to Kyoto for under $800?',
    source: `<p class="answer">A three-day trip fits under <strong>$800</strong> with two hotel nights and three activities.</p>
<div class="scenario">
<div class="visual">
<Budget total={total.value ?? 755} limit={800} />
</div>
<div class="controls">
<p>Adjust the nightly rate or swap an activity to see what fits.</p>
${range('Hotel per night', 'nights', 50, 250, 110, 5, '$')}
${travel.map((name, i) => '  <Option label="' + name + '" cost={' + [45, 80, 65, 95][i] + '} checked={extra' + i + '.value ?? ' + (i !== 2) + '} onChange={v => extra' + i + '.value = v} />').join('\n')}
</div>
</div>
<script>
  const nights = signal(110)
${travel.map((_, i) => '  const extra' + i + ' = signal(' + (i !== 2) + ')').join('\n')}
  const total = computed(() => 315 + 2 * nights.value
${[45, 80, 65, 95].map((v, i) => '    + (extra' + i + '.value ? ' + v + ' : 0)').join('\n')})
</script>`,
  },
  {
    id: 'shop',
    stack: ['Host Action · Zod', 'Radix ToggleGroup', 'Lucide', 'computed()'],
    label: 'Shopping',
    icon: ShoppingBag,
    question: 'Which laptop fits my budget for building React apps?',
    source: `<p class="answer">For a React project, start with <strong>16 GB of memory</strong>. Larger builds and local containers may need more.</p>
<div class="scenario">
<div class="visual">
<Product name={${JSON.stringify(products)}[model.value ?? 1] ?? "Studio 14 Pro"} memory={memory.value ?? 16} quote={display.value ?? "Check today's price"} />
</div>
<div class="controls">
<p>Choose a configuration, then request a sample quote.</p>
<Choice labels={${JSON.stringify(products)}} value={model.value ?? 1}
  onChange={v => model.value = v} />
<Range label="Memory" min={8} max={64} step={8} value={memory.value ?? 16} unit="GB"
  onChange={v => memory.value = v} />
<button class="primary" onClick={check}>Get quote</button>
</div>
</div>
<script>
  const model = signal(1)
  const memory = signal(16)
  const quote = signal("Check today's price")
  const ticket = signal(0)
  const selected = computed(() => model.value + "/" + memory.value)
  const requested = signal("")
  const display = computed(() => requested.value === selected.value
    ? quote.value : "Check today's price")
  async function check() {
    requested.value = selected.value
    const id = ++ticket.value
    quote.value = "Checking…"
    try {
      const result = await actions.price({
        model: model.value, memory: memory.value
      })
      if (id === ticket.value) quote.value = result
    } catch (e) {
      if (id === ticket.value) quote.value = "Unavailable"
    }
  }
</script>`,
  },
];
export type Example = (typeof examples)[number];

export const dshExamples: Example[] = [
  {
    id: 'quiz',
    stack: ['DSH catalog', 'Quiz buttons', 'Signals'],
    label: 'English quiz',
    icon: ListChecks,
    question: '出一道一般现在时的选择题，选完告诉我原因。',
    source: quiz,
  },
  {
    id: 'compound',
    stack: ['DSH catalog', 'Live curve', 'Signals'],
    label: 'Compound interest',
    icon: ChartSpline,
    question: '展示一个复利曲线',
    source: compound,
  },
];

export const sandboxExamples: Example[] = [
  {
    id: 'sandbox',
    label: 'Sandbox isolation',
    icon: ShieldCheck,
    stack: ['QuickJS-WASM', 'Web Worker', 'Host Action · Zod', 'CPU quota'],
    question: 'Prove that model code cannot escape or freeze the page.',
    source: `<p class="answer">Every expression and script in this reply runs in a <strong>QuickJS VM inside a Web Worker</strong>. The page only renders trusted host React components.</p>
<div class="scenario">
<div class="visual">
<Probe status={status.value ?? "Idle"} count={count.value ?? 0} />
</div>
<div class="controls">
<p>Each test misbehaves on purpose. The main-thread heartbeat keeps ticking.</p>
<button onClick={bump}>Update a signal</button>
<button onClick={forbidden}>Call unregistered action</button>
<button onClick={invalid}>Send invalid input</button>
<button class="danger" onClick={spin}>Run infinite loop</button>
</div>
</div>
<script>
  const status = signal("Idle")
  const count = signal(0)
  function bump() {
    count.value = count.value + 1
    status.value = "Signal updated inside the VM"
  }
  async function forbidden() {
    status.value = "Calling actions.readCookies()…"
    try {
      await actions.readCookies({})
      status.value = "Unexpected success"
    } catch (e) {
      status.value = "Blocked · " + e.message
    }
  }
  async function invalid() {
    status.value = "Calling actions.price({ model: 9 })…"
    try {
      await actions.price({ model: 9, memory: 2 })
    } catch (e) {
      status.value = "Rejected by Zod · " + e.message
    }
  }
  function spin() {
    while (true) {}
  }
</script>`,
  },
];
export const labExamples = [...examples, ...dshExamples, ...sandboxExamples];
