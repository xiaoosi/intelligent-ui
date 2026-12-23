import { it, expect } from 'vitest';
import { z } from 'zod';
import {
  generatePrompt,
  defineComponent,
  defineAction,
  event,
} from '../src/index';

const slider = defineComponent({
  name: 'Slider',
  description: 'Choose an amount',
  props: { value: z.number().min(0), onChange: event(z.number()) },
  component: () => null,
});

it('returns structured sections and omits arrays/actions when unused', () => {
  const prompt = generatePrompt([slider]);
  expect(prompt.arrays).toBe('');
  expect(prompt.actions).toBe('');
  expect(prompt.markup).toContain('className');
  expect(prompt.markup).not.toContain('Avoid CSS');
  expect(prompt.text).not.toContain('{{');
  expect(prompt.reactivity).toContain('BEFORE');
  expect(prompt.reactivity).toContain('parseInt');
  expect(prompt.reactivity).toContain('choice.value = "a"');
  expect(prompt.example.indexOf('<p>')).toBeLessThan(
    prompt.example.indexOf('<script>'),
  );
  const entry = JSON.parse(prompt.components.split('\n').at(-1)!);
  expect(entry.description).toBe('Choose an amount');
  expect(entry.props.properties.value.minimum).toBe(0);
  expect(entry.props.properties.onChange).toBeUndefined();
  expect(entry.events.onChange).toEqual([{ type: 'number' }]);
  expect(String(prompt)).toBe(prompt.text);
});

it('rejects conflicting registrations', () => {
  expect(() => generatePrompt([slider, slider])).toThrow('Duplicate component');
});

it('emits streaming array rules and nested examples when components have array props', () => {
  const table = defineComponent({
    name: 'Table',
    props: { rows: z.array(z.object({ amount: z.number() })).default([]) },
    component: () => null,
  });
  const prompt = generatePrompt([table]);
  expect(prompt.arrays).toContain('<item>');
  expect(prompt.components).toContain(
    '<Table><rows><item><amount>1</amount></item></rows></Table>',
  );
});

it('keeps examples for nested default arrays and emits actions section separately', () => {
  const chart = defineComponent({
    name: 'Chart',
    props: {
      series: z
        .array(z.object({ data: z.array(z.number()).default([]) }))
        .default([]),
    },
    component: () => null,
  });
  const quote = defineAction({
    name: 'quote',
    description: 'Fetch a quote',
    input: z.object({ seats: z.number() }),
    output: z.object({ total: z.number() }),
    handler: ({ seats }) => ({ total: seats * 10 }),
  });
  const prompt = generatePrompt([chart], [quote]);
  expect(prompt.components).toContain(
    '<Chart><series><item><data><item>1</item></data></item></series></Chart>',
  );
  expect(prompt.actions).toContain('Registered Host Actions');
  expect(prompt.actions).toContain('"action":"quote"');
  expect(prompt.reactivity).toContain('await actions.<name>(input)');
});
