import React from 'react';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { defineComponent, StreamRenderer } from '../src/index';

const definition = defineComponent({
  name: 'Chart',
  props: {
    title: z.string().optional(),
    data: z.array(z.object({ x: z.string(), y: z.number() })).default([]),
    series: z
      .array(
        z.object({ name: z.string(), data: z.array(z.number()).default([]) }),
      )
      .default([]),
  },
  component: (props) => <output>{JSON.stringify(props)}</output>,
});
function setup() {
  let content = '';
  const view = () => (
    <StreamRenderer content={content} streaming components={[definition]} />
  );
  const screen = render(view());
  return {
    screen,
    append(s: string) {
      content += s;
      screen.rerender(view());
      return screen.container.textContent!;
    },
  };
}
it('does not publish number prefixes and grows a series before its object closes', () => {
  const { screen, append } = setup();
  const first = append('<Chart><series><item name="A"><data><item>58');
  expect(JSON.parse(first).series).toEqual([{ name: 'A', data: [] }]);
  const node = screen.container.querySelector('output');
  expect(JSON.parse(append('.75</item><item>12')).series[0].data).toEqual([
    58.75,
  ]);
  expect(
    JSON.parse(append('0</item></data></item></series></Chart>')).series[0]
      .data,
  ).toEqual([58.75, 120]);
  expect(screen.container.querySelector('output')).toBe(node);
  screen.unmount();
});
it('supports streaming strings, inline object fields and nested tags', () => {
  const { screen, append } = setup();
  expect(JSON.parse(append('<Chart><title>Month')).title).toBe('Month');
  expect(
    JSON.parse(
      append('ly</title><data><item x="Jan" y={100}/><item><x>Feb</x><y>20'),
    ).data,
  ).toEqual([{ x: 'Jan', y: 100 }]);
  expect(JSON.parse(append('0</y></item></data></Chart>')).data).toEqual([
    { x: 'Jan', y: 100 },
    { x: 'Feb', y: 200 },
  ]);
  screen.unmount();
});
it('rejects duplicate props', () => {
  const { screen, append } = setup();
  expect(append('<Chart title="old"><title>new</title></Chart>')).toContain(
    'Duplicate prop Chart.title',
  );
  screen.unmount();
});

it('retains a valid series prefix and the mounted component on malformed data', () => {
  const { append, screen } = setup();
  append('<Chart><series><item name="A"><data><item>120</item>');
  const chart = screen.container.querySelector('output');
  append(
    '<item>oops</item><item>500</item></data></item></series></Chart><p>next</p>',
  );
  expect(screen.container.querySelector('output')).toBe(chart);
  expect(JSON.parse(chart!.textContent!).series[0].data).toEqual([120]);
  expect(screen.getByRole('alert').textContent).toContain('data[1]');
  expect(screen.getByText('next')).toBeTruthy();
  screen.unmount();
});

it('keeps stable siblings mounted without re-rendering them and appends after whitespace', () => {
  let renders = 0;
  const label = defineComponent({
    name: 'Label',
    props: {},
    component: () => {
      renders++;
      return <b>fixed</b>;
    },
  });
  const components = [definition, label];
  let source = '<Label/><Chart><data>';
  const view = () => (
    <StreamRenderer content={source} streaming components={components} />
  );
  const screen = render(view());
  for (let i = 0; i < 15; i++) {
    source += '\n <item x="n" y={' + i + '}/>';
    screen.rerender(view());
  }
  expect(renders).toBe(1);
  expect(
    JSON.parse(screen.container.querySelector('output')!.textContent!).data
      .length,
  ).toBe(15);
  screen.unmount();
});
