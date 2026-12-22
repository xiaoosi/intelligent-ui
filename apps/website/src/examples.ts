import {
  TrendingUp,
  ChartNoAxesCombined,
  Waypoints,
  ChartSpline,
  Plane,
  ShoppingBag,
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
const controls = (items: string[]) =>
  '<div class="controls">\n  ' + items.join('\n  ') + '\n</div>';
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
    label: 'Investing',
    icon: TrendingUp,
    question: 'How much could I save by investing $500 a month?',
    source: `<div class="scenario">
${controls([range('Monthly investment', 'payment', 50, 2000, 500, 50, '$'), range('Annual return', 'rate', 0, 15, 8, 0.5, '%'), range('Time horizon', 'years', 1, 40, 30, 1, 'yrs')])}
<script>
  const payment = signal(500)
  const rate = signal(8)
  const years = signal(30)
  function point(i) {
    const n = Math.round(i * years.value * 12 / 30)
    const r = rate.value / 1200
    const paid = payment.value * n
    const total = r === 0 ? paid :
      payment.value * (Math.pow(1 + r, n) - 1) / r
    return { month: n, paid, total }
  }
</script>
<Portfolio years={years.value} ceiling={point(30).total}>
  <points>
${Array.from({ length: 31 }, (_, i) => '    <item>{point(' + i + ')}</item>').join('\n')}
  </points>
</Portfolio>
</div>`,
  },
  {
    id: 'waves',
    label: 'Sine wave',
    icon: ChartSpline,
    question: 'How do amplitude, frequency and phase change a sine wave?',
    source: `<div class="scenario">
${controls([range('Amplitude', 'a', 0, 3, 1.5, 0.1), range('Frequency', 'b', 0.5, 4, 1, 0.1), range('Phase', 'c', -180, 180, 30, 5, '°')])}
<script>
  const a = signal(1.5)
  const b = signal(1)
  const c = signal(30)
</script>
<Wave amplitude={a.value} frequency={b.value} phase={c.value} />
</div>`,
  },
  {
    id: 'sales',
    label: 'Analytics',
    icon: ChartNoAxesCombined,
    question: 'Compare monthly revenue across our three regions.',
    source: `<script>
  const region = signal(0)
  const factors = [1, 0.78, 1.32]
</script>
<Choice labels={["North America","Europe","Asia"]} value={region.value}
  onChange={v => region.value = v} />
<Revenue>
  <rows>
${months.map((m, i) => '    <item name="' + m + '" amount={Math.round(' + [32, 43, 39, 52, 64, 62, 76, 67, 84, 88, 76, 99][i] + '000 * factors[region.value])} />').join('\n')}
  </rows>
</Revenue>`,
  },
  {
    id: 'system',
    label: 'Architecture',
    icon: Waypoints,
    question: 'Show me how an online payment moves through a system.',
    source: `<script>
  const view = signal(0)
</script>
<Choice labels={["Payment flow","Sequence diagram"]} value={view.value}
  onChange={v => view.value = v} />
<Diagram source={view.value === 0 ?
  "flowchart LR\\n A([Checkout]) --> B[API gateway]\\n B --> C[Payment service]\\n C --> D[(Ledger)]\\n C --> E[Event queue]\\n E --> F[Receipt]" :
  "sequenceDiagram\\n Customer->>Gateway: Checkout\\n Gateway->>Payments: Authorize\\n Payments->>Ledger: Record charge\\n Payments-->>Gateway: Approved\\n Gateway-->>Customer: Receipt"} />`,
  },
  {
    id: 'trip',
    label: 'Travel',
    icon: Plane,
    question: 'Can I plan a three-day trip to Kyoto for under $800?',
    source: `<script>
  const nights = signal(110)
${travel.map((_, i) => '  const extra' + i + ' = signal(' + (i !== 2) + ')').join('\n')}
  const total = computed(() => 315 + 2 * nights.value
${[45, 80, 65, 95].map((v, i) => '    + (extra' + i + '.value ? ' + v + ' : 0)').join('\n')})
</script>
<div class="scenario">
<div class="controls">
  ${range('Hotel per night', 'nights', 50, 250, 110, 5, '$')}
${travel.map((name, i) => '  <Option label="' + name + '" cost={' + [45, 80, 65, 95][i] + '} checked={extra' + i + '.value} onChange={v => extra' + i + '.value = v} />').join('\n')}
</div>
<Budget total={total.value} limit={800} />
</div>`,
  },
  {
    id: 'shop',
    label: 'Shopping',
    icon: ShoppingBag,
    question: 'Which laptop fits my budget for building React apps?',
    source: `<script>
  const model = signal(1)
  const memory = signal(16)
  const quote = signal("Check today's price")
  const ticket = signal(0)
  function clearQuote() {
    ticket.value++
    quote.value = "Check today's price"
  }
  async function check() {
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
</script>
<div class="scenario">
<div class="controls">
<Choice labels={${JSON.stringify(products)}} value={model.value}
  onChange={v => { model.value = v; clearQuote() }} />
<Range label="Memory" min={8} max={64} step={8} value={memory.value} unit="GB"
  onChange={v => { memory.value = v; clearQuote() }} />
<button class="primary" onClick={check}>Get quote</button>
</div>
<Product name={${JSON.stringify(products)}[model.value]} memory={memory.value} quote={quote.value} />
</div>`,
  },
];
export type Example = (typeof examples)[number];
