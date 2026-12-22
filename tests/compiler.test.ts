import { expect, it } from 'vitest';
import { Compiler, type Plan } from '../src/compiler';

function compile(chunks: string[]) {
  const plans: Plan[] = [];
  const c = new Compiler('b', (p) => plans.push(p));
  for (const chunk of chunks) c.write(chunk);
  c.finish();
  return { plans, roots: c.roots };
}

it('commits complete units once regardless of chunk boundaries', () => {
  const code =
    '<p>abc{cut.value ?? 0}</p><Slider min={0} value={cut.value ?? 0} onChange={v => cut.value = v}/><script>const cut=signal(0); const end="</script>"; function text(){return `x${cut.value}`}</script>';
  const whole = compile([code]);
  expect(whole.plans.map((p) => p.kind)).toEqual([
    'value',
    'value',
    'event',
    'script',
  ]);
  expect(whole.plans[2]?.target).toBe('cut');
  expect(compile([...code])).toEqual(whole);
  for (let i = 0; i < code.length; i += 7)
    expect(compile([code.slice(0, i), code.slice(i)])).toEqual(whole);
});
it('renders static nodes while waiting and never installs incomplete scripts', () => {
  const c = new Compiler('b', () => {
    throw Error('unexpected execution');
  });
  c.write('<p>ready</p><Slider value={1}/><script>const x=signal(');
  expect(c.roots.map((n) => n.tag)).toEqual(['p', 'Slider']);
  expect(() => c.finish()).toThrow('Incomplete');
});
it.each([
  'const x=y;const y=0',
  'function x(){return y.value} const y=signal(2)',
  'const a=f();function f(){return 1}',
])('rejects forward references in %s', (code) => {
  expect(() => compile(['<script>' + code + '</script>'])).toThrow(
    'FORWARD_REFERENCE',
  );
});
it('respects local shadowing', () => {
  expect(
    compile(['<script>function f(y){return y} const y=1</script>']).plans[0]
      ?.refs,
  ).toEqual([]);
});

it('preserves grouping in a signal initializer', () => {
  const { plans } = compile([
    '<script>const cut=signal /* comment */ ((1+2)*3)</script>',
  ]);
  expect(plans[0]?.code).toContain('__uiInit("cut",(1+2)*3)');
});

it('handles non-tag < in text and HTML boolean attributes across any chunk boundary', () => {
  const code =
    '<p>x < 5 and a <= b</p><p>< 3</p><button disabled>Stop</button><Chart stacked active label="A" /><Flag on/>';
  const whole = compile([code]);
  expect(whole.plans).toEqual([]);
  expect(whole.roots[0]?.children[0]?.text).toBe('x < 5 and a <= b');
  expect(whole.roots[1]?.children[0]?.text).toBe('< 3');
  expect(whole.roots[2]?.attrs.get('disabled')).toEqual({ literal: true });
  expect(whole.roots[3]?.attrs.get('stacked')).toEqual({ literal: true });
  expect(whole.roots[3]?.attrs.get('active')).toEqual({ literal: true });
  expect(whole.roots[3]?.attrs.get('label')).toEqual({ literal: 'A' });
  expect(whole.roots[4]?.attrs.get('on')).toEqual({ literal: true });
  expect(compile([...code])).toEqual(whole);
  for (let i = 0; i < code.length; i += 5)
    expect(compile([code.slice(0, i), code.slice(i)])).toEqual(whole);
});

it('fails fast on malformed tags instead of stalling until finish', () => {
  expect(() => new Compiler('b', () => {}).write('<div 123>')).toThrow(
    'Invalid tag syntax',
  );
  expect(() => new Compiler('b', () => {}).write('<Tag x=123>')).toThrow(
    'Invalid attribute value',
  );
  expect(() => new Compiler('b', () => {}).write('</1>')).toThrow(
    'Invalid closing tag',
  );
});

it('treats unary signed numbers as literals and fallbacks', () => {
  const { plans, roots } = compile([
    '<Range min={-180} max={+180} value={c.value ?? -30} />',
  ]);
  expect(roots[0]?.attrs.get('min')).toEqual({ literal: -180 });
  expect(roots[0]?.attrs.get('max')).toEqual({ literal: 180 });
  const valueAttr = roots[0]?.attrs.get('value');
  expect(valueAttr && 'plan' in valueAttr ? valueAttr.fallback : null).toBe(
    -30,
  );
  expect(plans).toHaveLength(1);
});

it('recognizes zero-arg literal setters as direct pre-declaration targets', () => {
  const { plans } = compile([
    '<button onClick={() => answer.value = "goes"}>goes</button>' +
      '<button onClick={() => delta.value = -5}>-5</button>' +
      '<button onClick={() => open.value = !open.value}>toggle</button>',
  ]);
  expect(plans.map((p) => p.target)).toEqual(['answer', 'delta', undefined]);
});

it('treats common standard JS globals as builtins', () => {
  const { plans } = compile([
    '<script>const x = signal("42"); const n = computed(() => parseInt(x.value, 10) + (isNaN(parseFloat("1.5")) ? 0 : new Set([1, 2]).size + new Map([["a", 1]]).size)); async function ok() { return Promise.resolve(encodeURIComponent("a b")) }</script>',
  ]);
  expect(plans[0]?.refs).toEqual([]);
  expect(() => compile(['<script>const Set = 1</script>'])).toThrow(
    'Reserved declaration',
  );
});
