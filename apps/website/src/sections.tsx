import { Fragment, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Check,
  Copy,
  Cpu,
  Minus,
  Radio,
  ShieldCheck,
  Waypoints,
  X,
  Zap,
} from 'lucide-react';

export function CopyButton({
  text,
  label = 'Copy source',
  children,
}: {
  text: string;
  label?: string;
  children?: ReactNode;
}) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
    } catch {
      setMessage('Select and copy');
      window.prompt('Copy this text', text);
    }
    setTimeout(() => setMessage(''), 1700);
  }
  return (
    <button
      className={'copy ' + (children ? 'command' : '')}
      title="Copy"
      aria-label={children ? 'Copy install command' : label}
      onClick={copy}
    >
      {children}
      {message ? <Check size={15} /> : <Copy size={15} />}
      {message && <small>{message}</small>}
    </button>
  );
}

/** Small, dependency-free highlighter for the static homepage snippets. */
const token =
  /(\/\/[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)|\b(import|from|export|const|await|async|return|new)\b|(<\/?[A-Z][\w.]*|\/>)|\b(defineComponent|defineAction|generatePrompt|event|signal|computed|StreamRenderer)\b|\b(\d+)\b/g;
export function Code({ code }: { code: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(token)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const kind = m[1]
      ? 'c'
      : m[2]
        ? 's'
        : m[3]
          ? 'k'
          : m[4]
            ? 't'
            : m[5]
              ? 'f'
              : 'n';
    out.push(
      <span key={m.index} className={'tok-' + kind}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  out.push(code.slice(last));
  return (
    <pre className="snippet">
      <code>{out}</code>
    </pre>
  );
}

function SectionHead({
  kicker,
  title,
  em,
  children,
}: {
  kicker: string;
  title: string;
  em: string;
  children: ReactNode;
}) {
  return (
    <div className="sectionHead">
      <span className="kicker">{kicker}</span>
      <h2>
        {title} <em>{em}</em>
      </h2>
      <p>{children}</p>
    </div>
  );
}

const ecosystem = [
  'Radix UI',
  'Recharts',
  'Mafs',
  'KaTeX',
  'Mermaid',
  'Lucide',
];
export function Capabilities() {
  return (
    <section className="section" id="how" aria-labelledby="how-title">
      <SectionHead
        kicker="How it works"
        title="Five ideas,"
        em="one tiny markup."
      >
        The model writes a few lines of markup. Your app does everything else —
        with the components, styles and APIs you already trust.
      </SectionHead>
      <h3 id="how-title" className="sr-only">
        Core capabilities
      </h3>
      <div className="bento">
        <article className="cell wide bridge">
          <header>
            <Blocks size={18} />
            <span>01 · Bridge</span>
          </header>
          <h3>Your React &amp; CSS ecosystem, not an iframe.</h3>
          <p>
            Each tag maps to a component you register. It renders as real React
            inside your tree, so it inherits your CSS variables, Tailwind
            classes and dark mode — flip the theme and every streamed reply
            restyles instantly.
          </p>
          <div className="bridgeFlow">
            <code className="markup">{'<Wave amplitude={a.value} />'}</code>
            <ArrowRight size={16} />
            <div className="pills">
              {ecosystem.map((name) => (
                <span key={name} className="pill">
                  {name}
                </span>
              ))}
              <span className="pill">Your CSS theme</span>
            </div>
          </div>
        </article>
        <article className="cell">
          <header>
            <Radio size={18} />
            <span>02 · Stream-first</span>
          </header>
          <h3>Usable before the reply ends.</h3>
          <p>
            Controls work before <code>{'<script>'}</code> arrives. When{' '}
            <code>signal(1.5)</code> lands, your edits are kept. Arrays fill{' '}
            <code>{'<item>'}</code> by <code>{'<item>'}</code>.
          </p>
          <ol className="timeline">
            <li>
              <i />
              Markup streams · curve draws
            </li>
            <li>
              <i />
              You drag amplitude to <b>2.4</b>
            </li>
            <li>
              <i />
              <code>signal(1.5)</code> arrives · <b>2.4 kept</b>
            </li>
          </ol>
        </article>
        <article className="cell half">
          <header>
            <Waypoints size={18} />
            <span>03 · Signals</span>
          </header>
          <h3>Components that talk to each other.</h3>
          <p>
            <code>signal()</code> and <code>computed()</code> keep sliders,
            switches and previews in sync locally — zero extra model round
            trips.
          </p>
          <Code
            code={`const hue = signal(24)
const contrast = computed(() =>
  ratio(accent(hue.value), white))`}
          />
          <div className="metric">
            <b>0</b> re-prompts per interaction
          </div>
        </article>
        <article className="cell half">
          <header>
            <Zap size={18} />
            <span>04 · Host actions</span>
          </header>
          <h3>Typed, scoped calls into your app.</h3>
          <p>
            Scripts call only the actions you register with{' '}
            <code>defineAction</code>. Zod checks input and output, with
            timeouts and an <code>AbortSignal</code>.
          </p>
          <Code code={`await actions.fare({ seat, bag, flex })`} />
          <div className="codes">
            {[
              'INVALID_INPUT',
              'INVALID_OUTPUT',
              'ACTION_TIMEOUT',
              'ACTION_NOT_REGISTERED',
            ].map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </article>
        <article className="cell sandbox">
          <header>
            <ShieldCheck size={18} />
            <span>05 · Sandbox</span>
          </header>
          <h3>QuickJS-WASM in a Web Worker.</h3>
          <p>
            The main thread only renders your trusted components. Model
            expressions and scripts run in an isolated VM with no DOM, network
            or globals.
          </p>
          <dl className="quotas">
            {[
              ['16 MiB', 'heap'],
              ['512 KiB', 'stack'],
              ['50 ms', 'CPU per turn'],
              ['128', 'async jobs'],
              ['64 KiB', 'per patch'],
            ].map(([v, k]) => (
              <div key={k}>
                <dt>{v}</dt>
                <dd>{k}</dd>
              </div>
            ))}
          </dl>
        </article>
      </div>
    </section>
  );
}

type Mark = 'yes' | 'no' | 'part';
const rows: [string, [Mark, string], [Mark, string], [Mark, string]][] = [
  [
    'Reuse your React & CSS',
    ['no', 'Separate document'],
    ['part', 'Fixed widget schema'],
    ['yes', 'Your components & theme'],
  ],
  [
    'Streaming rendering',
    ['part', 'srcdoc reloads reset state'],
    ['part', 'Display only, no local state'],
    ['yes', 'Incremental + pre-<script> edits'],
  ],
  [
    'Local JS & reactive sync',
    ['part', 'Inside the frame only'],
    ['no', 'Needs another prompt'],
    ['yes', 'Sandboxed JS + signal() / computed()'],
  ],
  [
    'Typed host actions',
    ['part', 'postMessage glue'],
    ['part', 'Hand-written handlers'],
    ['yes', 'Zod-validated defineAction'],
  ],
  [
    'Sandbox isolation',
    ['yes', 'Origin sandbox'],
    ['yes', 'No code runs'],
    ['yes', 'QuickJS VM in a Worker'],
  ],
];
const icon = { yes: Check, no: X, part: Minus };
export function Comparison() {
  return (
    <section className="section" id="compare" aria-labelledby="compare-title">
      <SectionHead
        kicker="Compare"
        title="Between artifacts and JSON,"
        em="a native middle."
      >
        HTML artifacts run in an isolated document and cannot reuse your React
        components or CSS theme. JSON UI reuses components but lacks local
        scripts. Intelligent UI streams straight into your React tree and stays
        sandboxed.
      </SectionHead>
      <h3 id="compare-title" className="sr-only">
        Comparison
      </h3>
      <div className="matrix" role="table" aria-label="Approach comparison">
        <div role="row" className="matrixHead">
          <span role="columnheader" />
          <span role="columnheader">HTML / iframe artifacts</span>
          <span role="columnheader">Static JSON UI</span>
          <span role="columnheader" className="ours">
            Intelligent UI
          </span>
        </div>
        {rows.map(([name, ...cells]) => (
          <div role="row" key={name}>
            <span role="rowheader">{name}</span>
            {cells.map(([mark, note], i) => {
              const Icon = icon[mark];
              return (
                <span
                  role="cell"
                  key={i}
                  className={'mark ' + mark + (i === 2 ? ' ours' : '')}
                >
                  <Icon size={15} aria-label={mark} />
                  {note}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

const steps = [
  {
    title: 'Register components and actions',
    note: 'Wrap the React components you already ship. Zod describes props and action payloads.',
    file: 'catalog.tsx',
    code: `import { defineComponent, defineAction, event } from '@xiaoosi/intelligent-ui'
import { Slider } from 'radix-ui'
import { z } from 'zod'

export const components = [
  defineComponent({
    name: 'Range',
    props: { label: z.string(), value: z.number(), onChange: event(z.number()) },
    component: ({ label, value, onChange }) => (
      <Slider.Root aria-label={label} value={[value]}
        onValueChange={([v]) => onChange?.(v)} />
    ),
  }),
]

export const actions = [
  defineAction({
    name: 'fare',
    input: z.object({ seat: z.string(), bag: z.boolean() }),
    output: z.string(),
    handler: (input, { abortSignal }) => getFare(input, abortSignal),
  }),
]`,
  },
  {
    title: 'Generate the system prompt',
    note: 'One call describes the markup, your components and every action to any model.',
    file: 'prompt.ts',
    code: `import { generatePrompt } from '@xiaoosi/intelligent-ui'
import { components, actions } from './catalog'

// Send .text as the system prompt, or recompose sections (markup, reactivity, components, ...).
export const system = generatePrompt(components, actions).text`,
  },
  {
    title: 'Render the stream',
    note: 'Pass the growing text. The renderer manages the Worker, signals and actions for you.',
    file: 'Reply.tsx',
    code: `import { StreamRenderer } from '@xiaoosi/intelligent-ui'
import { components, actions } from './catalog'

export function Reply({ text }) {
  return (
    <StreamRenderer content={text}
      components={components} actions={actions} />
  )
}`,
  },
];
export function Integration({ docs }: { docs: string }) {
  return (
    <section className="section" id="start" aria-labelledby="start-title">
      <SectionHead kicker="Get started" title="Three steps," em="four imports.">
        <code>defineComponent</code>, <code>defineAction</code>,{' '}
        <code>generatePrompt</code> and <code>StreamRenderer</code>. No scopes
        or block IDs to manage.
      </SectionHead>
      <h3 id="start-title" className="sr-only">
        Integration steps
      </h3>
      <ol className="steps">
        {steps.map((step, i) => (
          <li key={step.file} className="step">
            <div className="stepCopy">
              <span className="stepNo">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.note}</p>
            </div>
            <div className="codeCard">
              <div className="codeBar">
                <span>{step.file}</span>
                <CopyButton
                  text={step.code}
                  label={'Copy step ' + (i + 1) + ' code'}
                />
              </div>
              <Code code={step.code} />
            </div>
          </li>
        ))}
      </ol>
      <div className="closing">
        <div>
          <h3>
            Watch it run <em>under the hood.</em>
          </h3>
          <p>
            The Playground shows the stream cursor, the Worker, and every host
            action call.
          </p>
        </div>
        <div className="closingLinks">
          <a href="#playground/seats" className="primary">
            Open Playground <ArrowRight size={16} />
          </a>
          <a href={docs} className="secondary" target="_blank" rel="noreferrer">
            Read the SDK docs <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ repo }: { repo: string }) {
  return (
    <div className="siteFoot">
      <span>
        <Cpu size={14} /> Intelligent UI · MIT · v0.1.0
      </span>
      <span className="footLinks">
        {[
          ['Examples', '#examples'],
          ['How it works', '#how'],
          ['Playground', '#playground'],
          ['GitHub', repo],
        ].map(([name, href]) => (
          <Fragment key={name}>
            <a
              href={href}
              {...(href!.startsWith('http')
                ? { target: '_blank', rel: 'noreferrer' }
                : {})}
            >
              {name}
            </a>
          </Fragment>
        ))}
      </span>
    </div>
  );
}
