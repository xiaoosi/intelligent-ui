import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { z } from 'zod';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import { isDark, useSchemeVersion } from './util';

let counter = 0;
let queue: Promise<unknown> = Promise.resolve();
// mermaid keeps global state, so renders run one at a time.
function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const THEMES = {
  light: {
    background: 'transparent',
    primaryColor: '#fff6ee',
    primaryBorderColor: '#db693d',
    primaryTextColor: '#302721',
    secondaryColor: '#f4f3ef',
    tertiaryColor: '#faf9f6',
    lineColor: '#898177',
    textColor: '#302721',
    actorBkg: '#fff5ec',
    actorBorder: '#da6d47',
    signalColor: '#42352d',
    noteBkgColor: '#f4f3ef',
    noteBorderColor: '#deddd6',
  },
  dark: {
    background: 'transparent',
    primaryColor: '#3a261d',
    primaryBorderColor: '#ff865b',
    primaryTextColor: '#f3f1e9',
    secondaryColor: '#2c2b26',
    tertiaryColor: '#21211e',
    lineColor: '#a7a49b',
    textColor: '#f3f1e9',
    actorBkg: '#3a261d',
    actorBorder: '#ff865b',
    signalColor: '#e4e1d8',
    noteBkgColor: '#2c2b26',
    noteBorderColor: '#403e38',
  },
};

// Mermaid 11/12 need SVG-only labels; v13 always renders them and warns on the removed key.
const legacy = (
  'prepare' in mermaid
    ? {}
    : { htmlLabels: false, flowchart: { htmlLabels: false } }
) as Record<string, never>;

/** Rejects init directives, click handlers and links before Mermaid sees the source. */
const unsafe =
  /%%\s*\{|^\s*click\s|\bhref\b|javascript:|<\s*\/?\s*(script|iframe|object|embed|foreignObject|style)/im;

export const Diagram = defineComponent({
  name: 'Diagram',
  description:
    'Mermaid diagram (flowchart, sequence, state, ER, class, gantt…). Prefer header (e.g. "flowchart LR") plus one statement per <lines><item>…</item></lines> so it renders while streaming; or pass the full Mermaid text as source. No init directives, click handlers or links.',
  props: {
    title: z.string().default(''),
    header: z.string().default(''),
    lines: z.array(z.string()).max(60).default([]),
    source: z.string().max(4000).default(''),
  },
  component: ({ title, header, lines, source }) => {
    const box = useRef<HTMLElement>(null);
    const [img, setImg] = useState('');
    const [failed, setFailed] = useState(false);
    const scheme = useSchemeVersion();
    const text = (
      header.trim() ? [header.trim(), ...lines].join('\n') : source
    ).trim();
    useEffect(() => {
      if (!text || (header.trim() && !lines.length)) return;
      let live = true;
      const dark = isDark(box.current);
      void serial(async () => {
        if (!live) return;
        try {
          if (unsafe.test(text)) throw Error('Unsafe diagram');
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: 'base',
            darkMode: dark,
            fontFamily: FONT,
            themeVariables: {
              fontFamily: FONT,
              ...(dark ? THEMES.dark : THEMES.light),
            },
            ...legacy,
          });
          await mermaid.parse(text);
          if (!live) return;
          const { svg } = await mermaid.render(
            'iui-diagram-' + ++counter,
            text,
          );
          if (!live) return;
          setImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
          setFailed(false);
        } catch {
          // Keep the last valid SVG while later lines stream in.
          if (live) setFailed(true);
        }
      });
      return () => {
        live = false;
      };
    }, [text, scheme]);
    return (
      <figure
        ref={box}
        className="iui-kit iui-card iui-diagram"
        aria-busy={!img || undefined}
      >
        {title && (
          <div className="iui-head">
            <span className="iui-title">{title}</span>
          </div>
        )}
        {img ? (
          <img src={img} alt={title || 'Diagram'} />
        ) : (
          <div className="iui-wait" role={failed ? 'status' : undefined}>
            {failed ? 'Waiting for a valid diagram…' : 'Drawing diagram…'}
          </div>
        )}
      </figure>
    );
  },
});
