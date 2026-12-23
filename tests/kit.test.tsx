import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generatePrompt, StreamRenderer, type Definition } from '../src/index';
import {
  Chart,
  Choice,
  coreComponents,
  Metric,
  Slider,
  Surface3D,
  Table,
  tailwindPrompt,
  Toggle,
} from '../packages/kit/src/index';
import { createFormula, Formula } from '../packages/kit/src/formula';
import { Diagram } from '../packages/kit/src/diagram';

const all: readonly Definition[] = [...coreComponents, Formula, Diagram];

function stream(content: string, components: readonly Definition[] = all) {
  const view = (c: string) => (
    <StreamRenderer content={c} components={components} />
  );
  const screen = render(view(content));
  return {
    screen,
    container: screen.container,
    set(next: string) {
      screen.rerender(view(next));
    },
  };
}

/** Renders a component directly with parsed (defaulted) props plus optional event handlers. */
function direct(
  def: Definition,
  props: Record<string, unknown>,
  events: Record<string, unknown> = {},
) {
  const parsed = def.data.parse(props);
  return render(<>{def.render({ ...parsed, ...events })}</>);
}

const alerts = (root: HTMLElement) =>
  [...root.querySelectorAll('[role="alert"]')].map((n) => n.textContent);

let calls: string[] = [];
beforeEach(() => {
  calls = [];
  // jsdom has no canvas backend: record 2D context calls instead.
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) =>
      key in target
        ? target[key]
        : (...args: unknown[]) => {
            calls.push(String(key));
            void args;
          },
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('registry & prompt', () => {
  it('exports 7 uniquely named core components and the optional entries', () => {
    expect(coreComponents.map((c) => c.name)).toEqual([
      'Slider',
      'Choice',
      'Toggle',
      'Metric',
      'Chart',
      'Table',
      'Surface3D',
    ]);
    expect(Formula.name).toBe('Formula');
    expect(Diagram.name).toBe('Diagram');
    for (const def of all) expect(def.description?.length).toBeGreaterThan(20);
  });

  it('generates a valid prompt with an arrays section and no errors', () => {
    const prompt = generatePrompt(coreComponents);
    expect(prompt.arrays).toContain('<item>');
    expect(prompt.text).toContain(prompt.arrays);
    const lines = prompt.components
      .split('\n')
      .slice(1)
      .map((l) => JSON.parse(l));
    expect(lines.map((l) => l.name)).toEqual(coreComponents.map((c) => c.name));
    expect(lines.find((l) => l.name === 'Table').structure).toBe(
      '<Table><title>A</title><columns><item>A</item></columns><rows><item><item>A</item></item></rows></Table>',
    );
    expect(lines.find((l) => l.name === 'Chart').description).toContain(
      '<points><item x={0} y={12}/></points>',
    );
    expect(lines.find((l) => l.name === 'Slider').events.onChange).toEqual([
      { type: 'number' },
    ]);
    expect(() =>
      generatePrompt([...coreComponents, Formula, Diagram]),
    ).not.toThrow();
  });

  it('ships a concise three-line Tailwind prompt add-on', () => {
    const lines = tailwindPrompt.split('\n');
    expect(lines).toHaveLength(3);
    expect(tailwindPrompt).toContain('grid gap-3');
    expect(tailwindPrompt).toContain('text-muted-foreground');
  });

  it('validates props with zod and applies defaults', () => {
    expect(Slider.data.parse({ label: 'Rate', value: 3 })).toEqual({
      label: 'Rate',
      min: 0,
      max: 100,
      step: 1,
      value: 3,
      unit: '',
    });
    expect(
      Slider.data.safeParse({ label: 'R', value: 1, step: 0 }).success,
    ).toBe(false);
    expect(Choice.data.safeParse({ options: [], value: 0 }).success).toBe(
      false,
    );
    expect(Choice.data.safeParse({ options: ['a'], value: 1.5 }).success).toBe(
      false,
    );
    expect(Toggle.data.safeParse({ label: 'x', checked: 'yes' }).success).toBe(
      false,
    );
    expect(Metric.data.parse({ label: 'MRR', value: 12 }).tone).toBe('neutral');
    expect(
      Metric.data.safeParse({ label: 'x', value: 1, tone: 'red' }).success,
    ).toBe(false);
    expect(Chart.data.parse({}).type).toBe('line');
    expect(
      Chart.data.safeParse({
        series: Array.from({ length: 7 }, (_, i) => ({ name: 'S' + i })),
      }).success,
    ).toBe(false);
    expect(
      (Chart.data.parse({ series: [{ name: 'A' }] }) as { series: unknown[] })
        .series[0],
    ).toEqual({
      name: 'A',
      dashed: false,
      points: [],
    });
    expect(Table.data.safeParse({ columns: [] }).success).toBe(false);
    expect(Surface3D.data.safeParse({ grid: [[1, 2]] }).success).toBe(false);
    expect(Surface3D.data.parse({ grid: [[1], [2]] }).zLabel).toBe('z');
    expect(Formula.data.safeParse({ tex: 'x'.repeat(1001) }).success).toBe(
      false,
    );
    expect(Diagram.data.parse({}).lines).toEqual([]);
    expect(Chart.data.safeParse({ bogus: 1 }).success).toBe(false);
  });

  it('renders every component cleanly through StreamRenderer', () => {
    const { container } = stream(
      [
        '<Slider label="Rate" value={4} unit="%" />',
        '<Choice label="Plan" value={1}><options><item>Basic</item><item>Pro</item></options></Choice>',
        '<Toggle label="Insurance" detail="+$35" checked />',
        '<Metric label="Revenue" value={12400} unit="$" delta="+8%" tone="positive" />',
        '<Chart title="Growth"><points><item x={0} y={1}/><item x={1} y={3}/></points></Chart>',
        '<Table><columns><item>Name</item><item>Score</item></columns><rows><item><item>Ann</item><item>9</item></item></rows></Table>',
        '<Surface3D><grid><item><item>0</item><item>1</item></item><item><item>1</item><item>0</item></item></grid></Surface3D>',
        '<Formula tex="a^2+b^2=c^2" />',
        '<Diagram header="flowchart LR"><lines><item>A --> B</item></lines></Diagram>',
      ].join(''),
    );
    expect(alerts(container)).toEqual([]);
    for (const cls of [
      'slider',
      'choice',
      'toggle',
      'metric',
      'chart',
      'table',
      'surface',
      'formula',
      'diagram',
    ])
      expect(
        container.querySelector('.iui-kit.iui-' + cls),
        cls,
      ).not.toBeNull();
    expect(container.querySelector('.iui-metric-value')!.textContent).toBe(
      '$12,400',
    );
    expect(
      container.querySelector('.iui-badge')!.getAttribute('data-tone'),
    ).toBe('positive');
    expect(container.querySelector('.iui-slider output')!.textContent).toBe(
      '4%',
    );
  });

  it('reports invalid props once a component closes', () => {
    const { container } = stream(
      '<Choice value={0}><options></options></Choice>',
    );
    expect(alerts(container)).toEqual(['Invalid props for Choice']);
  });
});

describe('controls', () => {
  it('disables Slider, Choice and Toggle without onChange', () => {
    const { container } = stream(
      '<Slider label="A" value={5} /><Choice value={0}><options><item>x</item><item>y</item></options></Choice><Toggle label="T" checked={false} />',
    );
    expect(
      (container.querySelector('input[type="range"]') as HTMLInputElement)
        .disabled,
    ).toBe(true);
    const radios =
      container.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    expect([...radios].every((r) => r.disabled)).toBe(true);
    expect(radios[0]!.getAttribute('aria-checked')).toBe('true');
    const sw = container.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(sw.disabled).toBe(true);
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(container.querySelectorAll('[data-disabled]')).toHaveLength(3);
  });

  it('Slider fires a typed number, fills its track and formats by step', () => {
    const onChange = vi.fn();
    const { container } = direct(
      Slider,
      { label: 'Rate', min: 0, max: 10, step: 0.5, value: 2, unit: 'ms' },
      { onChange },
    );
    const input = container.querySelector('input')!;
    expect(input.disabled).toBe(false);
    expect(input.style.getPropertyValue('--pct')).toBe('20%');
    expect(container.querySelector('output')!.textContent).toBe('2.0\u202fms');
    fireEvent.change(input, { target: { value: '7.5' } });
    expect(onChange).toHaveBeenCalledWith(7.5);
    expect(typeof onChange.mock.calls[0]![0]).toBe('number');
    expect(input.style.getPropertyValue('--pct')).toBe('75%');
  });

  it('Slider clamps out-of-range values and supports reversed bounds', () => {
    const { container } = direct(Slider, {
      label: 'x',
      min: 10,
      max: 0,
      value: 50,
    });
    const input = container.querySelector('input')!;
    expect(input.min).toBe('0');
    expect(input.max).toBe('10');
    expect(input.value).toBe('10');
  });

  it('Choice fires the selected index on click and arrow keys', () => {
    const onChange = vi.fn();
    const { getAllByRole, getByRole } = direct(
      Choice,
      { label: 'Plan', options: ['A', 'B', 'C'], value: 0 },
      { onChange },
    );
    expect(
      getByRole('radiogroup').getAttribute('aria-labelledby'),
    ).toBeTruthy();
    fireEvent.click(getAllByRole('radio')[2]!);
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(getAllByRole('radio')[2]!.getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(getAllByRole('radio')[2]!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(getAllByRole('radio')[0]!, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it('Toggle fires a typed boolean', () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = direct(
      Toggle,
      { label: 'Tangent', detail: 'Show tangent', checked: false },
      { onChange },
    );
    expect(getByText('Show tangent')).toBeTruthy();
    fireEvent.click(getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(getByRole('switch').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });
});

describe('Chart', () => {
  const pts =
    '<points><item x={0} y={2}/><item x={1} y={-1}/><item x={2} y={4}/></points>';
  it.each(['line', 'area', 'bar', 'scatter'] as const)('renders %s', (type) => {
    const { container } = stream(
      `<Chart title="T" type="${type}" unit="%">${pts}</Chart>`,
    );
    expect(alerts(container)).toEqual([]);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('aria-label')).toContain('3 points');
    const paths = svg.querySelectorAll('.iui-series path');
    if (type === 'line') expect(paths).toHaveLength(1);
    if (type === 'area') expect(paths).toHaveLength(2);
    if (type === 'bar') {
      expect(svg.querySelectorAll('rect')).toHaveLength(3);
      expect(svg.querySelectorAll('.iui-axis')).toHaveLength(1); // zero baseline
    }
    if (type === 'scatter') {
      expect(paths).toHaveLength(0);
      expect(svg.querySelectorAll('circle')).toHaveLength(3);
    }
    expect(container.querySelector('.iui-readout strong')!.textContent).toBe(
      '4%',
    );
  });

  it('renders multi-series with legend values and dashed references', () => {
    const { container } = stream(
      '<Chart type="line"><series>' +
        '<item name="Model"><points><item x={0} y={1}/><item x={1} y={2}/></points></item>' +
        '<item name="Baseline" dashed><points><item x={0} y={1}/><item x={1} y={1}/></points></item>' +
        '</series></Chart>',
    );
    const legend = container.querySelectorAll('.iui-legend li');
    expect([...legend].map((l) => l.textContent)).toEqual([
      'Model2',
      'Baseline1',
    ]);
    const dashed = container.querySelectorAll('path[stroke-dasharray]');
    expect(dashed).toHaveLength(1);
  });

  it('draws origin axes for math curves spanning zero', () => {
    const { container } = stream(
      '<Chart originAxes xLabel="x"><points><item x={-3} y={-1}/><item x={0} y={0}/><item x={3} y={1}/></points></Chart>',
    );
    expect(container.querySelectorAll('.iui-axis')).toHaveLength(2);
    const plain = stream(
      '<Chart><points><item x={1} y={1}/><item x={2} y={3}/></points></Chart>',
    );
    expect(plain.container.querySelectorAll('.iui-axis')).toHaveLength(0);
  });

  it('streams points progressively and shows a waiting state first', () => {
    const { container, set } = stream('<Chart title="Loss"><points>');
    expect(container.querySelector('.iui-wait')!.textContent).toContain(
      'Waiting',
    );
    set('<Chart title="Loss"><points><item x={0} y={5}/><item x={1} y={3}/>');
    const figure = container.querySelector('figure');
    expect(
      container.querySelector('svg')!.getAttribute('aria-label'),
    ).toContain('2 points');
    set(
      '<Chart title="Loss"><points><item x={0} y={5}/><item x={1} y={3}/><item x={2} y={2}/></points></Chart>',
    );
    expect(
      container.querySelector('svg')!.getAttribute('aria-label'),
    ).toContain('3 points');
    expect(container.querySelector('figure')).toBe(figure);
  });

  it('spaces categorical x evenly and supports keyboard / pointer readout', () => {
    const { container } = stream(
      '<Chart type="bar" unit="$"><points><item x="Jan" y={10}/><item x="Feb" y={30}/><item x="Mar" y={20}/></points></Chart>',
    );
    const ticks = [
      ...container.querySelectorAll('.iui-ticks text[text-anchor="middle"]'),
    ].map((t) => t.textContent);
    expect(ticks).toEqual(['Jan', 'Feb', 'Mar']);
    const readout = () => container.querySelector('.iui-readout')!.textContent;
    expect(readout()).toBe('$20Mar');
    const plot = container.querySelector<HTMLElement>('.iui-plot')!;
    fireEvent.keyDown(plot, { key: 'ArrowLeft' });
    expect(readout()).toBe('$30Feb');
    fireEvent.keyDown(plot, { key: 'Home' });
    expect(readout()).toBe('$10Jan');
    expect(container.querySelector('.iui-band')).not.toBeNull();
    fireEvent.keyDown(plot, { key: 'Escape' });
    expect(container.querySelector('.iui-band')).toBeNull();
    const svg = container.querySelector('svg')!;
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 560,
    } as DOMRect);
    fireEvent(
      svg,
      new MouseEvent('pointermove', { bubbles: true, clientX: 540 }),
    );
    expect(readout()).toBe('$20Mar');
  });

  it('places numeric x proportionally', () => {
    const { container } = direct(Chart, {
      type: 'scatter',
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 10, y: 0 },
      ],
    });
    const cx = [...container.querySelectorAll('circle')].map((c) =>
      Number(c.getAttribute('cx')),
    );
    expect((cx[1]! - cx[0]!) / (cx[2]! - cx[0]!)).toBeCloseTo(0.1, 5);
  });
});

describe('Table', () => {
  it('streams rows and sorts numerically and lexicographically on click', () => {
    const head =
      '<Table title="Plans"><columns><item>Plan</item><item>Price</item><item>Share</item></columns><rows>';
    const { container, set } = stream(head);
    expect(container.querySelector('.iui-wait')!.textContent).toContain(
      'Waiting',
    );
    set(
      head + '<item><item>Pro</item><item>$1,200</item><item>40%</item></item>',
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
    set(
      head +
        '<item><item>Pro</item><item>$1,200</item><item>40%</item></item>' +
        '<item><item>basic</item><item>$90</item><item>5%</item></item>' +
        '<item><item>Team</item><item>$300.50</item><item>55%</item></item></rows></Table>',
    );
    const col = (i: number) =>
      [...container.querySelectorAll('tbody tr')].map(
        (r) => r.children[i]!.textContent,
      );
    expect(col(0)).toEqual(['Pro', 'basic', 'Team']);
    expect(container.querySelector('td[data-num]')).not.toBeNull();
    expect(container.querySelectorAll('td:first-child[data-num]')).toHaveLength(
      0,
    );
    const headers = container.querySelectorAll<HTMLButtonElement>('th button');
    fireEvent.click(headers[1]!);
    expect(col(1)).toEqual(['$90', '$300.50', '$1,200']);
    expect(headers[1]!.parentElement!.getAttribute('aria-sort')).toBe(
      'ascending',
    );
    fireEvent.click(headers[1]!);
    expect(col(1)).toEqual(['$1,200', '$300.50', '$90']);
    fireEvent.click(headers[1]!);
    expect(col(0)).toEqual(['Pro', 'basic', 'Team']);
    fireEvent.click(headers[0]!);
    expect(col(0)).toEqual(['basic', 'Pro', 'Team']);
    expect(container.querySelector('.iui-head')!.textContent).toContain(
      '3 rows',
    );
  });

  it('pads short rows', () => {
    const { container } = direct(Table, { columns: ['a', 'b'], rows: [['1']] });
    expect(container.querySelectorAll('tbody td')).toHaveLength(2);
  });
});

describe('Surface3D', () => {
  it('mounts a high-DPI canvas and paints depth-sorted quads', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    const { container } = stream(
      '<Surface3D title="Saddle" zLabel="loss"><grid>' +
        [
          [1, 0, 1],
          [0, 0, 0],
          [1, 0, 1],
        ]
          .map(
            (r) =>
              '<item>' +
              r.map((v) => '<item>' + v + '</item>').join('') +
              '</item>',
          )
          .join('') +
        '</grid></Surface3D>',
    );
    const canvas = container.querySelector('canvas')!;
    expect(canvas.getAttribute('role')).toBe('slider');
    expect(canvas.width).toBe(480 * 2);
    expect(calls.filter((c) => c === 'fill')).toHaveLength(4);
    expect(
      container.querySelector('.iui-ramp')!.getAttribute('aria-label'),
    ).toBe('loss from 0 to 1');
    vi.unstubAllGlobals();
  });

  it('handles non-square, flat and partially streamed grids without throwing', () => {
    const wide = direct(Surface3D, {
      grid: [
        [0, 1, 2, 3, 4],
        [1, 2, 3, 4, 5],
        [2, 3, 4, 5, 6],
      ],
    });
    expect(calls.filter((c) => c === 'fill')).toHaveLength(8);
    wide.unmount();
    calls = [];
    const flat = direct(Surface3D, {
      grid: [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    });
    expect(calls.filter((c) => c === 'fill')).toHaveLength(2);
    expect(flat.container.querySelector('.iui-ramp')!.textContent).toBe('00');
    flat.unmount();
    calls = [];
    const ragged = direct(Surface3D, { grid: [[1, 2, 3], [4, 5, 6], [7]] });
    expect(calls.filter((c) => c === 'fill')).toHaveLength(2);
    ragged.unmount();
    const empty = direct(Surface3D, { grid: [[], []] });
    expect(empty.container.querySelector('canvas')).toBeNull();
    expect(empty.container.querySelector('.iui-wait')).not.toBeNull();
  });

  it('rotates with arrow keys and pointer drag', () => {
    const { container } = direct(Surface3D, {
      grid: [
        [0, 1],
        [1, 2],
      ],
    });
    const canvas = container.querySelector('canvas')!;
    const before = canvas.getAttribute('aria-valuenow');
    act(() => {
      fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    });
    expect(canvas.getAttribute('aria-valuenow')).not.toBe(before);
    const turned = canvas.getAttribute('aria-valuenow');
    fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    expect(canvas.getAttribute('aria-valuetext')).toMatch(/pitch \d+°/);
    const pointer = (type: string, clientX: number) =>
      fireEvent(
        canvas,
        new MouseEvent(type, { bubbles: true, clientX, clientY: 0 }),
      );
    pointer('pointerdown', 0);
    pointer('pointermove', 120);
    pointer('pointerup', 120);
    expect(canvas.getAttribute('aria-valuenow')).toMatch(/^\d+$/);
    expect(canvas.getAttribute('aria-valuenow')).not.toBe(turned);
  });
});

describe('Formula', () => {
  it('renders KaTeX HTML + MathML by default', () => {
    const { container } = stream(
      '<Formula tex="\\frac{a}{b}" caption="Ratio" />',
      [Formula],
    );
    expect(alerts(container)).toEqual([]);
    expect(
      container.querySelector('.iui-formula .katex-display'),
    ).not.toBeNull();
    expect(container.querySelector('.katex-html')).not.toBeNull();
    expect(container.querySelector('math')).not.toBeNull();
    expect(container.querySelector('figcaption')!.textContent).toBe('Ratio');
  });

  it('renders pure MathML for strict CSP hosts and supports inline mode', () => {
    const MathML = createFormula({ output: 'mathml' });
    const { container } = stream('<Formula tex="x^2" display={false} />', [
      MathML,
    ]);
    expect(container.querySelector('math')).not.toBeNull();
    expect(container.querySelector('.katex-html')).toBeNull();
    expect(container.querySelector('span.iui-formula')).not.toBeNull();
  });

  it('keeps the last valid render while partial TeX streams in', () => {
    const { container, set } = stream('<Formula tex="x+1" />', [Formula]);
    const first = container.querySelector('.iui-math')!.innerHTML;
    set('<Formula tex="x+1" /><Formula tex="\\frac{x" />');
    const [a, b] = container.querySelectorAll('.iui-math');
    expect(a!.innerHTML).toBe(first);
    expect(b!.innerHTML).toContain('katex'); // first render ever falls back to inline error text
  });
});

describe('Diagram', () => {
  // Mermaid measures text with the real (null) jsdom canvas context.
  beforeEach(() => vi.restoreAllMocks());
  it(
    'renders Mermaid as a safe SVG image and keeps it while lines stream',
    { timeout: 15000 },
    async () => {
      const head =
        '<Diagram title="Flow" header="flowchart LR"><lines><item>A --> B</item>';
      const { container, set } = stream(head, [Diagram]);
      await waitFor(
        () => expect(container.querySelector('img')).not.toBeNull(),
        { timeout: 5000 },
      );
      const img = container.querySelector('img')!;
      expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
      expect(img.getAttribute('alt')).toBe('Flow');
      expect(container.querySelector('svg, script')).toBeNull();
      const first = img.getAttribute('src');
      set(head + '<item>B --');
      await new Promise((r) => setTimeout(r, 50));
      expect(container.querySelector('img')!.getAttribute('src')).toBe(first);
      set(head + '<item>B --> C</item></lines></Diagram>');
      await waitFor(
        () =>
          expect(container.querySelector('img')!.getAttribute('src')).not.toBe(
            first,
          ),
        {
          timeout: 5000,
        },
      );
      expect(
        decodeURIComponent(
          container.querySelector('img')!.getAttribute('src')!,
        ),
      ).toContain('C');
    },
  );

  it('rejects directives and click handlers', async () => {
    const { container } = stream(
      '<Diagram><source>flowchart LR\nA --> B\nclick A call alert()</source></Diagram>',
      [Diagram],
    );
    await waitFor(() =>
      expect(container.querySelector('[role="status"]')).not.toBeNull(),
    );
    expect(container.querySelector('img')).toBeNull();
  });
});
