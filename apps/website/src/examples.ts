import { ListChecks } from 'lucide-react';
import { quiz, compound } from '../../dsh/src/prompt';
import {
  ChartNoAxesCombined,
  Waypoints,
  ChartSpline,
  Activity,
  Palette,
  Armchair,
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
export const examples = [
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
    id: 'motion',
    stack: ['SVG Physics', 'CSS Motion', 'Radix Slider', 'Radix ToggleGroup'],
    label: 'Spring lab',
    icon: Activity,
    question: 'How does a spring curve feel different from ease-out?',
    source: `<p class="answer">A spring is <strong>physics, not a fixed curve</strong>: it can overshoot, then settles on its own clock. Ease-out only slows down.</p>
<div class="scenario">
<div class="visual">
<SpringLab stiffness={stiffness.value ?? 200} damping={damping.value ?? 12} />
</div>
<div class="controls">
<p>Pick a preset, then loosen the damping to watch it bounce.</p>
<Choice labels={["Snappy","Bouncy","Gentle"]} value={preset.value ?? 1}
  onChange={choose} />
${range('Stiffness', 'stiffness', 60, 400, 200, 10)}
${range('Damping', 'damping', 4, 40, 12, 1)}
</div>
</div>
<script>
  const presets = [[380, 30], [200, 12], [100, 20]]
  const stiffness = signal(200)
  const damping = signal(12)
  const preset = computed(() => presets.findIndex(
    p => p[0] === stiffness.value && p[1] === damping.value))
  function choose(i) {
    stiffness.value = presets[i][0]
    damping.value = presets[i][1]
  }
</script>`,
  },
  {
    id: 'theme',
    stack: ['CSS Variables', 'WCAG Math', 'Radix Slider', 'Radix ToggleGroup'],
    label: 'Theme studio',
    icon: Palette,
    question: 'Design a warm accent palette that passes WCAG AA contrast.',
    source: `<p class="answer">This <strong>burnt orange</strong> keeps button labels above AA on every surface. The sandbox recomputes the ratio as you tune it.</p>
<div class="scenario">
<div class="visual">
<ThemePreview hue={hue.value ?? 24} chroma={72} radius={radius.value ?? 10}
  surface={surface.value ?? 0} contrast={contrast.value ?? 5.4} />
</div>
<div class="controls">
<p>Shift the hue toward yellow and watch AA fail, then try Ink.</p>
${range('Accent hue', 'hue', 0, 360, 24, 1, '°')}
${range('Corner radius', 'radius', 0, 20, 10, 1, 'px')}
<Choice labels={["Paper","Sand","Ink"]} value={surface.value ?? 0}
  onChange={v => surface.value = v} />
</div>
</div>
<script>
  const hue = signal(24)
  const radius = signal(10)
  const surface = signal(0)
  function lum(r, g, b) {
    const lin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  }
  const contrast = computed(() => {
    const l = surface.value === 2 ? 0.68 : 0.38
    const a = 0.72 * Math.min(l, 1 - l)
    const ch = n => {
      const k = (n + hue.value / 30) % 12
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    }
    const fill = lum(ch(0), ch(8), ch(4))
    const text = surface.value === 2 ? lum(29 / 255, 27 / 255, 24 / 255) : 1
    return (Math.max(fill, text) + 0.05) / (Math.min(fill, text) + 0.05)
  })
</script>`,
  },
  {
    id: 'seats',
    stack: ['Seat Map', 'Radix Switch', 'Host Action · Zod', 'computed()'],
    label: 'Seat picker',
    icon: Armchair,
    question: 'Pick an aisle or window seat and check the live fare.',
    source: `<p class="answer">Window seat <strong>2A</strong> is still open. Tap any free seat, add extras, then check the live fare.</p>
<div class="scenario">
<div class="visual">
<SeatMap seat={seat.value ?? "2A"} taken={["1B","1C","2D","3B","4A","4C","5B","5D"]}
  bag={bag.value ?? true} flex={flex.value ?? false}
  quote={status.value ?? "Fare not checked yet"}
  onSelect={s => seat.value = s} />
</div>
<div class="controls">
<p>Seats work right away. The fare comes from a typed host action.</p>
<Option label="Checked bag" cost={35} checked={bag.value ?? true}
  onChange={v => bag.value = v} />
<Option label="Flex refund" cost={45} checked={flex.value ?? false}
  onChange={v => flex.value = v} />
<button class="primary" onClick={lockFare}>Check live fare</button>
</div>
</div>
<script>
  const seat = signal("2A")
  const bag = signal(true)
  const flex = signal(false)
  const quote = signal("")
  const asked = signal("")
  const ticket = signal(0)
  const picked = computed(() => seat.value + bag.value + flex.value)
  const status = computed(() => asked.value === picked.value
    ? quote.value : "Fare not checked yet")
  async function lockFare() {
    asked.value = picked.value
    const id = ++ticket.value
    quote.value = "Checking live fare…"
    try {
      const result = await actions.fare({
        seat: seat.value, bag: bag.value, flex: flex.value
      })
      if (id === ticket.value) quote.value = result
    } catch (e) {
      if (id === ticket.value) quote.value = "Fare unavailable"
    }
  }
</script>`,
  },
  {
    id: 'sales',
    stack: ['Recharts', 'Radix ToggleGroup', 'Streaming <item>'],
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
    stack: ['Mermaid', 'Radix ToggleGroup', 'Streaming <item>'],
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
    status.value = 'Calling actions.fare({ seat: "9Z" })…'
    try {
      await actions.fare({ seat: "9Z", bag: "yes" })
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
