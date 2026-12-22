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
