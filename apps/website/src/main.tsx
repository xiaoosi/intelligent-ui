import { htmlTags } from '../../../src/tags';
import { dshComponents } from '../../dsh/src/components';
import { instructions as dshPrompt } from '../../dsh/src/prompt';
import '../../dsh/src/charts.css';
import { z } from 'zod';
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  lazy,
  Suspense,
  useMemo,
  type ReactNode,
} from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DropdownMenu } from 'radix-ui';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Github,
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
import { components, actions } from './registry';
import { examples, dshExamples, labExamples, type Example } from './examples';
import Knot from './Knot';
import './style.css';
const Editor = lazy(() => import('./Editor'));
const repo = 'https://github.com/xiaoosi/intelligent-ui';
const install = 'npm i @xiaoosi/intelligent-ui@alpha zod@^4';
const docs = repo + '/blob/main/docs/sdk.md';
function CopyButton({
  text,
  children,
}: {
  text: string;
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
      aria-label={children ? 'Copy install command' : 'Copy source'}
      onClick={copy}
    >
      {children}
      {message ? <Check size={15} /> : <Copy size={15} />}
      {message && <small>{message}</small>}
    </button>
  );
}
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
          <img src="./mark.svg" width="31" alt="" />
          Intelligent UI
        </a>
        <nav>
          <a href="#examples">Examples</a>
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
          href={repo + '/releases/tag/intelligent-ui-v0.1.0-alpha.0'}
          target="_blank"
          rel="noreferrer"
        >
          <span />
          v0.1.0-alpha.0 <ArrowUpRight size={13} />
        </a>
        <h1>
          Interactive by default.
          <br />
          <em>
            Streaming by design<span>.</span>
          </em>
        </h1>
        <p>
          Turn AI responses into React components people can use before
          generation finishes.
        </p>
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
  const dsh = dshExamples.includes(ex);
  const catalog = dsh ? dshComponents : components;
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
  const [prompt, showPrompt] = useState(false);
  const [mobile, narrow] = useState(false);
  const [version, bump] = useState(0);
  const [side, showSide] = useState(() => innerWidth > 900);
  const [width, resize] = useState(42);
  const [scope, setScope] = useState<ReturnType<typeof createScope>>();
  const instructions = useMemo(
    () =>
      lab && prompt
        ? dsh
          ? dshPrompt
          : generatePrompt(components, actions)
        : '',
    [lab, prompt, dsh],
  );
  const status = useRef({ rate, paused });
  status.current = { rate, paused };
  const text = program.text;
  const done = pos >= text.length;
  useLayoutEffect(() => {
    const current = createScope({
      components: catalog,
      actions: dsh ? [] : actions,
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
  }, [program, text, catalog, dsh]);
  function start(stream: boolean) {
    pause(false);
    run({ text: lab ? draft : ex.source, stream, autoplay: false });
  }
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
    <div className={dsh ? 'viewer iui-reply' : 'viewer'}>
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
        {preview}
      </div>
    );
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
        {tools}
        <button className="primary" onClick={() => start(false)}>
          <Play size={14} /> Run
        </button>
      </div>
      <div className="workspace">
        {side && (
          <aside>
            <h4>DSH Web</h4>
            <Examples
              items={dshExamples}
              ex={ex}
              select={(item) => {
                if (innerWidth <= 900) showSide(false);
                select(item);
              }}
            />
            <h4>React examples</h4>
            <Examples
              select={(item) => {
                if (innerWidth <= 900) showSide(false);
                select(item);
              }}
              ex={ex}
            />
            <h4>Components</h4>
            <details className="signature">
              <summary>HTML</summary>
              <code>{htmlTags}</code>
              <code>button · onClick()</code>
            </details>
            {catalog.map((c) => {
              const props =
                z.toJSONSchema(c.data, { io: 'input' }).properties ?? {};
              return (
                <details key={c.name} className="signature">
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
          </aside>
        )}
        <section className="sourcePane" style={{ flexBasis: width + '%' }}>
          <div className="tool">
            <button
              className={!prompt ? 'chosen' : ''}
              onClick={() => showPrompt(false)}
            >
              <Code2 size={15} />
              Source
            </button>
            <button
              className={prompt ? 'chosen' : ''}
              onClick={() => showPrompt(true)}
            >
              <BookOpen size={15} />
              Prompt
            </button>
            <div className="flex-1" />
            {!prompt && (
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
            <CopyButton text={prompt ? instructions : draft} />
          </div>
          <Suspense fallback="Loading…">
            <Editor
              key={String(prompt) + version}
              dark={dark}
              value={prompt ? instructions : draft}
              onChange={prompt ? undefined : edit}
            />
          </Suspense>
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
              <small>{dsh ? 'DSH Web' : 'React'} · Simulated stream</small>
              {ex.question}
            </div>
            <div className={mobile ? 'device mobile' : 'device'}>{preview}</div>
          </div>
          <div className="runtime" role="status">
            <span>
              {problem
                ? 'Error'
                : done
                  ? 'Complete'
                  : paused
                    ? 'Paused'
                    : 'Streaming'}
            </span>
            <span>
              {draft !== text
                ? 'Edited · Run to update'
                : pos + ' / ' + text.length + ' chars'}
            </span>
          </div>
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
    function navigate() {
      route(location.hash);
      const target = labExamples.find(
        (e) => e.id === location.hash.split('/')[1],
      );
      if (target) choose(target);
      else if (!location.hash.startsWith('#playground'))
        choose((old) => (dshExamples.includes(old) ? examples[0]! : old));
      if (location.hash === '#examples')
        requestAnimationFrame(() =>
          document.getElementById('examples')?.scrollIntoView(),
        );
      else window.scrollTo(0, 0);
    }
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
                Edit in Playground <ArrowUpRight size={14} />
              </a>
            </footer>
          )}
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
