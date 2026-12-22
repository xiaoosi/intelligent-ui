import { it, expect } from 'vitest';
import { z } from 'zod';
import { generatePrompt, defineComponent, event } from '../src/index';
const slider = defineComponent({
  name: 'Slider',
  description: 'Choose an amount',
  props: { value: z.number().min(0), onChange: event(z.number()) },
  component: () => null,
});
it('derives inputs and positional event arguments from the registry', () => {
  const prompt = generatePrompt([slider]);
  const entry = JSON.parse(prompt.split('\n').at(-1)!);
  expect(entry.description).toBe('Choose an amount');
  expect(entry.props.properties.value.minimum).toBe(0);
  expect(entry.props.properties.onChange).toBeUndefined();
  expect(entry.events.onChange).toEqual([{ type: 'number' }]);
  expect(prompt).toContain('<item>');
  expect(prompt).toContain('BEFORE');
});
it('rejects conflicting registrations', () => {
  expect(() => generatePrompt([slider, slider])).toThrow('Duplicate component');
});
it('shows nested array tags with real field names', () => {
  const table = defineComponent({
    name: 'Table',
    props: { rows: z.array(z.object({ amount: z.number() })).default([]) },
    component: () => null,
  });
  expect(generatePrompt([table])).toContain(
    '<Table><rows><item><amount>1</amount></item></rows></Table>',
  );
});
it('keeps examples for nested default arrays', () => {
  const chart = defineComponent({
    name: 'Chart',
    props: {
      series: z
        .array(z.object({ data: z.array(z.number()).default([]) }))
        .default([]),
    },
    component: () => null,
  });
  expect(generatePrompt([chart])).toContain(
    '<Chart><series><item><data><item>1</item></data></item></series></Chart>',
  );
});
