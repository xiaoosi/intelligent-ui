import { htmlTags } from '../../../src/tags';
import { z } from 'zod';
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  lazy,
  Suspense,
  useMemo,
} from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DropdownMenu } from 'radix-ui';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Github,
  Activity,
  Cpu,
  Hand,
  PanelBottom,
  ShieldCheck,
  Moon,
  Sun,
  Pause,
  Play,
  RotateCcw,
  MessageSquareText,
  Terminal,
  X,
  PanelLeft,
  Monitor,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import {
  StreamRenderer,
  createScope,
  generatePrompt,
} from '@xiaoosi/intelligent-ui';
import {
  components,
  actions,
  sandboxComponents,
  onAction,
  type ActionEntry,
} from './registry';
import {
  examples,
  sandboxExamples,
  playgroundExamples,
  labExamples,
  type Example,
} from './examples';
import {
  CopyButton,
  Capabilities,
  Comparison,
  Integration,
  SiteFooter,
} from './sections';
import Knot from './Knot';
import './style.css';
const Editor = lazy(() => import('./Editor'));
const repo = 'https://github.com/xiaoosi/intelligent-ui';
const install = 'npm i @xiaoosi/intelligent-ui zod@^4';
const docs = repo + '/blob/main/docs/sdk.md';
function Header({
  dark,
  toggle,
  lab,
}: {
  dark: boolean;
  toggle: () => void;
  lab: boolean;
}) {
  return (
    <header className="siteHead">
      <div className="navWrap">
        <a href="#home" className="brand">
          <svg
            viewBox="0 0 32 32"
            width="26"
            height="26"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="4"
              width="10.5"
              height="10.5"
              rx="3"
              fill="currentColor"
            />
            <rect
              x="17.5"
              y="4"
              width="10.5"
              height="10.5"
              rx="5.25"
              fill="var(--accent)"
            />
            <rect
              x="4"
              y="17.5"
              width="24"
              height="10.5"
              rx="3"
              fill="currentColor"
            />
          </svg>
          Intelligent UI
        </a>
        <nav>
          <a href="#examples">Examples</a>
          <a href="#how">How it works</a>
          <a href="#playground" className={lab ? 'active' : ''}>
            Playground
          </a>
          <a href={docs} target="_blank" rel="noreferrer">
            Docs <ArrowUpRight size={14} />
          </a>
        </nav>
        <div className="navRight">
          <a
            className="icon"
            aria-label="GitHub"
            href={repo}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={19} />
          </a>
          <span className="divider" />
          <button className="icon" onClick={toggle} aria-label="Toggle theme">
            {dark ? <Sun size={19} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Hero({ id, dark }: { id: string; dark: boolean }) {
  return (
    <div className="hero">
      <div className="heroCopy">
        <a
          className="release"
          href={repo + '/releases/tag/intelligent-ui-v0.1.0'}
          target="_blank"
          rel="noreferrer"
        >
          <span />
          v0.1.0 <ArrowUpRight size={13} />
        </a>
        <h1>
          Your React components,
          <br />
          <em>
            streamed into the chat<span>.</span>
          </em>
        </h1>
        <p>
          Models write a few lines of markup. Your app renders real React —
          Radix, Recharts, Mafs, KaTeX, Mermaid — styled by your own CSS and
          usable before the reply finishes. Signals and actions run in a
          sandboxed QuickJS Worker.
        </p>
        <ul className="proof" aria-label="Highlights">
          <li>Not an iframe</li>
          <li>Not static JSON</li>
          <li>Interactive mid-stream</li>
        </ul>
        <div className="ctas">
          <a href={'#playground/' + id} className="primary">
            Open Playground <ArrowRight size={16} />
          </a>
          <CopyButton text={install}>
            <Terminal size={15} />
            <code>{install}</code>
          </CopyButton>
        </div>
      </div>
      <Knot dark={dark} />
    </div>
  );
}
function Examples({
  items = examples,
  ex,
  select,
}: {
  items?: Example[];
  ex: Example;
  select: (ex: Example) => void;
}) {
  return (
    <div className="examples" role="group" aria-label="Examples">
      {items.map((item) => (
        <button
          aria-pressed={ex === item}
          key={item.id}
          onClick={(e) => {
            select(item);
            e.currentTarget.scrollIntoView({
              block: 'nearest',
              inline: 'nearest',
            });
          }}
        >
          <item.icon size={17} strokeWidth={1.8} />
          {item.label}
        </button>
      ))}
    </div>
  );
}
function Speed({ rate, set }: { rate: number; set: (r: number) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="speed" aria-label="Playback speed">
        {rate ? rate + '×' : 'Instant'}
        <ChevronDown size={13} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="popup" sideOffset={7} align="end">
          {[0.5, 1, 2, 5, 0].map((r) => (
            <DropdownMenu.Item key={r} onSelect={() => set(r)}>
              {r ? r + '×' : 'Instant'}
              {r === rate && <Check size={14} />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
function Source({
  value,
  dark,
  id,
}: {
  value: string;
  dark: boolean;
  id: string;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="tiny">
        <Code2 size={16} /> Source
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content className="dialog" aria-describedby={undefined}>
          <div className="tool">
            <Dialog.Title>Example source</Dialog.Title>
            <CopyButton text={value} />
            <Dialog.Close aria-label="Close source">
              <X size={17} />
            </Dialog.Close>
          </div>
          <Suspense fallback="Loading…">
            <Editor value={value} dark={dark} />
          </Suspense>
          <a className="primary" href={'#playground/' + id}>
            Open Playground <ArrowRight size={15} />
          </a>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
type Phase = 'markup' | 'script' | 'interactive' | 'paused' | 'halted';
const phaseLabel: Record<Phase, string> = {
  markup: 'Markup streaming',
  script: 'Script executing',
  interactive: 'Interactive',
  paused: 'Paused',
  halted: 'Sandbox halted',
};
function phaseOf(
  text: string,
  pos: number,
  paused: boolean,
  problem: string,
): Phase {
  if (problem) return 'halted';
  if (pos >= text.length) return 'interactive';
  if (paused) return 'paused';
  const script = text.indexOf('<script>');
  return script >= 0 && pos > script ? 'script' : 'markup';
}
function Stack({ items }: { items: readonly string[] }) {
  return (
    <ul className="stack" aria-label="Bridged React stack">
      {items.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}
const format = (v: unknown): string =>
  Array.isArray(v)
    ? '[' + v.map(format).join(', ') + ']'
    : v && typeof v === 'object'
      ? Object.keys(v).length
        ? '{ ' +
          Object.entries(v)
            .map(([k, x]) => k + ': ' + format(x))
            .join(', ') +
          ' }'
        : '{}'
      : String(JSON.stringify(v));
function Inspector({
  ex,
  phase,
  worker,
  log,
  problem,
  chars,
}: {
  ex: Example;
  phase: Phase;
  worker: string;
  log: ActionEntry[];
  problem: string;
  chars: string;
}) {
  const [open, setOpen] = useState(() => innerWidth > 680 && innerHeight > 640);
  const sandbox = sandboxExamples.includes(ex);
  return (
    <div className={'inspector' + (open ? ' open' : '')}>
      <div className="runtime" role="status">
        <span className={'phase ' + phase}>
          <i />
          {phaseLabel[phase]}
        </span>
        <span className="worker">
          <Cpu size={13} />
          {worker}
        </span>
        <span className="chars">{chars}</span>
        <button
          className="inspectToggle"
          aria-expanded={open}
          aria-controls="inspector-body"
          onClick={() => setOpen(!open)}
        >
          <PanelBottom size={14} />
          Inspector
        </button>
      </div>
      {open && (
        <div className="inspectBody" id="inspector-body">
          <section>
            <h5>
              <ShieldCheck size={13} /> Sandbox
            </h5>
            <p className="sandboxState">
              {problem
                ? 'Worker stopped · page still responsive'
                : worker.startsWith('Static')
                  ? 'No code to run · plain markup'
                  : 'QuickJS VM · 16 MiB · 50 ms/turn'}
            </p>
            {problem && <p className="sandboxError">{problem}</p>}
            {!sandbox && (
              <a className="sandboxLink" href="#playground/sandbox">
                Sandbox tests <ArrowRight size={13} />
              </a>
            )}
          </section>
          <section>
            <h5>
              <Activity size={13} /> Bridged React stack
            </h5>
            <Stack items={ex.stack} />
          </section>
          <section className="logPane">
            <h5>
              <Hand size={13} /> Host action log
            </h5>
            <ol className="actionLog" role="log" aria-label="Host action log">
              {log.length === 0 && (
                <li className="empty">
                  {ex.id === 'seats'
                    ? 'Press “Check live fare” to call actions.fare()'
                    : ex.id === 'order'
                      ? 'Press “Place order” to call actions.placeOrder()'
                      : sandbox
                        ? 'Rejected calls never reach host handlers'
                        : 'No host actions called yet'}
                </li>
              )}
              {log.map((e) => (
                <li key={e.id} className={e.status}>
                  <code>
                    actions.{e.name}({format(e.input)})
                  </code>
                  <span>
                    {' → '}Zod OK
                    {e.status === 'pending'
                      ? ' → pending…'
                      : e.status === 'aborted'
                        ? ' → aborted'
                        : ' → ' +
                          e.ms +
                          'ms → ' +
                          format(e.output) +
                          (e.status === 'invalid' ? ' · INVALID_OUTPUT' : '')}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
function Demo({
  ex,
  lab,
  dark,
  select,
}: {
  ex: Example;
  lab: boolean;
  dark: boolean;
  select: (item: Example) => void;
}) {
  const sandbox = sandboxExamples.includes(ex);
  const catalog = sandbox ? sandboxComponents : components;
  const [intro] = useState(
    () =>
      lab &&
      !sessionStorage.getItem('iui-played') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (intro) sessionStorage.setItem('iui-played', '1');
  }, [intro]);
  const [draft, edit] = useState(ex.source);
  const [program, run] = useState({
    text: ex.source,
    autoplay:
      (intro || !lab) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
    stream: false,
  });
  const [paused, pause] = useState(false);
  const [rate, speed] = useState(1);
  const [pos, progress] = useState(0);
  const [problem, error] = useState('');
  const [tab, setTab] = useState<'source' | 'prompt' | 'components'>('source');
  const [mobile, narrow] = useState(false);
  const [version, bump] = useState(0);
  const [side, showSide] = useState(() => innerWidth > 900);
  const [width, resize] = useState(42);
  const [scope, setScope] = useState<ReturnType<typeof createScope>>();
  const [log, setLog] = useState<ActionEntry[]>([]);
  useEffect(
    () =>
      lab
        ? onAction((entry) =>
            setLog((old) =>
              [entry, ...old.filter((e) => e.id !== entry.id)].slice(0, 6),
            ),
          )
        : undefined,
    [lab],
  );
  const instructions = useMemo(
    () =>
      lab && tab === 'prompt' ? generatePrompt(catalog, actions).text : '',
    [lab, tab, catalog],
  );
  const status = useRef({ rate, paused });
  status.current = { rate, paused };
  const text = program.text;
  const done = pos >= text.length;
  useLayoutEffect(() => {
    const current = createScope({
      components: catalog,
      actions,
      onError: (e) => error(e.message),
    });
    setScope(current);
    error('');
    progress(0);
    const animate = program.autoplay || program.stream;
    let p = animate ? 0 : text.length;
    let frame = 0,
      previous = performance.now();
    function push() {
      const end = Math.min(text.length, Math.floor(p));
      try {
        current.update({
          blockId: 'preview',
          content: text.slice(0, end),
          streaming: end < text.length,
        });
        progress(end);
        if (end === text.length) current.finish();
      } catch (e) {
        error(String(e));
        return;
      }
      if (end < text.length && !current.error)
        frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      const delta = Math.max(0, now - previous);
      previous = now;
      if (status.current.paused) {
        frame = requestAnimationFrame(tick);
        return;
      }
      p += status.current.rate
        ? delta * (program.autoplay && !lab ? 0.47 : 0.26) * status.current.rate
        : text.length;
      push();
    }
    push();
    return () => {
      cancelAnimationFrame(frame);
      current.dispose();
    };
  }, [program, text, catalog]);
  function start(stream: boolean) {
    pause(false);
    run({ text: lab ? draft : ex.source, stream, autoplay: false });
  }
  const phase = phaseOf(text, pos, paused, problem);
  const tools = (
    <div className="tools">
      <button
        className="tiny"
        aria-label={done || problem ? 'Replay' : paused ? 'Resume' : 'Pause'}
        onClick={() => (done || problem ? start(true) : pause(!paused))}
      >
        {done || problem ? (
          <RotateCcw size={15} />
        ) : paused ? (
          <Play size={15} />
        ) : (
          <Pause size={15} />
        )}
        <span>{done || problem ? 'Replay' : paused ? 'Resume' : 'Pause'}</span>
      </button>
      <Speed rate={rate} set={speed} />
      {!lab && (
        <>
          <span className="divider" />
          <Source value={text} dark={dark} id={ex.id} />
        </>
      )}
    </div>
  );
  const preview = (
    <div className="viewer">
      {scope && <StreamRenderer scope={scope} blockId="preview" />}
      {problem && !scope?.error && <p role="alert">{problem}</p>}
      {!done && !problem && (
        <div
          className="streamProgress"
          style={{ width: (100 * pos) / text.length + '%' }}
        />
      )}
    </div>
  );
  if (!lab)
    return (
      <div className="demoPanel">
        <div className="demoBar">
          <div className="question">
            <MessageSquareText size={18} color="var(--muted)" />
            {ex.question}
          </div>
          {tools}
        </div>
        <div className="demoMeta">
          <Stack items={ex.stack} />
          <span className={'hint ' + phase} aria-live="polite">
            {phase === 'interactive' ? (
              <>
                <i />
                Live · state runs in a QuickJS Worker
              </>
            ) : phase === 'halted' ? (
              <>
                <i />
                Halted
              </>
            ) : (
              <>
                <i />
                {phase === 'paused' ? 'Paused' : phaseLabel[phase]} · drag a
                control now — your edit survives <code>{'<script>'}</code>
              </>
            )}
          </span>
        </div>
        {preview}
      </div>
    );
  const pick = (item: Example) => {
    if (innerWidth <= 900) showSide(false);
    select(item);
  };
  const streaming = !done && !problem && draft === text;
  const playing = streaming && !paused;
  return (
    <div className="lab">
      <div className="labHead">
        <button
          className="icon"
          onClick={() => showSide(!side)}
          aria-label="Toggle examples"
        >
          <PanelLeft size={17} />
        </button>
        <strong>{ex.label}</strong>
        <div className="tools">
          <Speed rate={rate} set={speed} />
        </div>
        <button
          className="primary"
          onClick={() => (streaming ? pause(!paused) : start(true))}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div className="workspace">
        {side && (
          <aside>
            <h4>Examples</h4>
            <Examples items={playgroundExamples} select={pick} ex={ex} />
            <h4>Sandbox tests</h4>
            <Examples items={sandboxExamples} ex={ex} select={pick} />
          </aside>
        )}
        <section className="sourcePane" style={{ flexBasis: width + '%' }}>
          <div className="tool">
            <button
              className={tab === 'source' ? 'chosen' : ''}
              onClick={() => setTab('source')}
            >
              <Code2 size={15} />
              Source
            </button>
            <button
              className={tab === 'prompt' ? 'chosen' : ''}
              onClick={() => setTab('prompt')}
            >
              <BookOpen size={15} />
              Prompt
            </button>
            <button
              className={tab === 'components' ? 'chosen' : ''}
              onClick={() => setTab('components')}
            >
              <Blocks size={15} />
              Components
            </button>
            <div className="flex-1" />
            {tab === 'source' && !done && draft === text && (
              <span
                className={'scriptBadge' + (phase === 'script' ? ' on' : '')}
              >
                {phase === 'script' ? '<script> arrived' : 'No <script> yet'}
              </span>
            )}
            {tab === 'source' && (
              <button
                aria-label="Reset source"
                onClick={() => {
                  edit(ex.source);
                  bump(version + 1);
                  pause(false);
                  run({ text: ex.source, autoplay: false, stream: false });
                }}
              >
                <RefreshCw size={15} />
              </button>
            )}
            {tab !== 'components' && (
              <CopyButton text={tab === 'prompt' ? instructions : draft} />
            )}
          </div>
          {tab === 'components' ? (
            <div className="catalogPane">
              <div className="catalogGroup">
                <h5>Registered React components</h5>
                {catalog.map((c) => {
                  const props =
                    z.toJSONSchema(c.data, { io: 'input' }).properties ?? {};
                  return (
                    <details key={c.name} className="signature" open>
                      <summary>{c.name}</summary>
                      {Object.entries(props).map(([key, field]) => (
                        <code key={key}>
                          {key} ·{' '}
                          {typeof field === 'object'
                            ? String(field.type ?? 'value')
                            : 'value'}
                        </code>
                      ))}
                      {[...c.events].map(([name, args]) => (
                        <code key={name}>
                          {name}(
                          {args.map((a) => z.toJSONSchema(a).type).join(', ')})
                        </code>
                      ))}
                    </details>
                  );
                })}
              </div>
              <div className="catalogGroup">
                <h5>Built-in HTML allowlist</h5>
                <details className="signature" open>
                  <summary>HTML</summary>
                  <code>{htmlTags}</code>
                  <code>button · onClick()</code>
                </details>
              </div>
            </div>
          ) : (
            <Suspense fallback="Loading…">
              <Editor
                key={tab + version}
                dark={dark}
                value={tab === 'prompt' ? instructions : draft}
                onChange={tab === 'prompt' ? undefined : edit}
                streamed={
                  tab === 'source' && draft === text && !done ? pos : undefined
                }
              />
            </Suspense>
          )}
        </section>
        <div
          role="separator"
          aria-label="Resize editor"
          aria-orientation="vertical"
          aria-valuenow={width}
          tabIndex={0}
          className="handle"
          onKeyDown={(e) =>
            resize(
              Math.min(
                70,
                Math.max(
                  25,
                  width +
                    (e.key === 'ArrowLeft'
                      ? -3
                      : e.key === 'ArrowRight'
                        ? 3
                        : 0),
                ),
              ),
            )
          }
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              const b = e.currentTarget.parentElement!.getBoundingClientRect();
              const start =
                e.currentTarget.previousElementSibling!.getBoundingClientRect()
                  .left;
              resize(
                Math.min(
                  70,
                  Math.max(25, (100 * (e.clientX - start)) / b.width),
                ),
              );
            }
          }}
        />
        <section className="previewPane">
          <div className="tool">
            <b>Preview</b>
            <div className="flex-1" />
            <button
              className={!mobile ? 'chosen' : ''}
              aria-label="Desktop preview"
              onClick={() => narrow(false)}
            >
              <Monitor size={16} />
            </button>
            <button
              className={mobile ? 'chosen' : ''}
              aria-label="Mobile preview"
              onClick={() => narrow(true)}
            >
              <Smartphone size={16} />
            </button>
          </div>
          <div className="paper">
            <div className="labRequest">
              <small>
                {sandbox ? 'Sandbox test' : 'React'} · Simulated stream
              </small>
              {ex.question}
            </div>
            <div className={mobile ? 'device mobile' : 'device'}>{preview}</div>
          </div>
          <Inspector
            ex={ex}
            phase={phase}
            worker={
              problem
                ? 'Worker terminated'
                : /\{|<script/.test(text)
                  ? 'Active Worker · Isolated VM'
                  : 'Static · No Worker'
            }
            log={log}
            problem={problem}
            chars={
              draft !== text
                ? 'Edited · Play to update'
                : pos + ' / ' + text.length + ' chars'
            }
          />
        </section>
      </div>
    </div>
  );
}
function App() {
  const [dark, setDark] = useState(
    () => localStorage.getItem('iui-theme') === 'dark',
  );
  const [hash, route] = useState(location.hash);
  const [ex, choose] = useState(
    () =>
      labExamples.find((e) => e.id === location.hash.split('/')[1]) ??
      examples[0]!,
  );
  const lab = hash.startsWith('#playground');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('iui-theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => {
    const section = () => {
      const id = location.hash.slice(1);
      const el = id && !id.includes('/') ? document.getElementById(id) : null;
      if (el && id !== 'home') {
        requestAnimationFrame(() => el.scrollIntoView());
        return true;
      }
      return false;
    };
    function navigate() {
      route(location.hash);
      const target = labExamples.find(
        (e) => e.id === location.hash.split('/')[1],
      );
      if (target) choose(target);
      else if (!location.hash.startsWith('#playground'))
        choose((old) => (examples.includes(old) ? old : examples[0]!));
      if (!section()) window.scrollTo(0, 0);
    }
    section();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  const select = (item: Example) => {
    choose(item);
    if (lab) history.replaceState(null, '', '#playground/' + item.id);
  };
  return (
    <>
      <Header dark={dark} toggle={() => setDark(!dark)} lab={lab} />
      <main>
        {!lab && <Hero id={ex.id} dark={dark} />}
        <div className={lab ? '' : 'showcase'} id="examples">
          {!lab && <Examples select={select} ex={ex} />}
          <Demo
            key={ex.id + lab}
            ex={ex}
            dark={dark}
            lab={lab}
            select={select}
          />
          {!lab && (
            <footer>
              <span>Interactive example · Simulated stream</span>
              <a href={'#playground/' + ex.id}>
                Open in Playground · see the Worker &amp; action log{' '}
                <ArrowUpRight size={14} />
              </a>
            </footer>
          )}
        </div>
        {!lab && (
          <>
            <Capabilities />
            <Comparison />
            <Integration docs={docs} />
            <SiteFooter repo={repo} />
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
