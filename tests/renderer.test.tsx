import React, { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import { StreamRenderer } from '../src/index';

it('keeps static nodes mounted in StrictMode over duplicate snapshots', () => {
  const view = (content: string, streaming = true) => (
    <StrictMode>
      <StreamRenderer content={content} streaming={streaming} />
    </StrictMode>
  );
  const first = '<section><p>ready</p>';
  const screen = render(view(first));
  const node = screen.getByText('ready');
  screen.rerender(view(first));
  screen.rerender(view(first + '<strong>done</strong></section>', false));
  expect(screen.getByText('ready')).toBe(node);
  expect(screen.getByText('done')).toBeTruthy();
  screen.unmount();
});
import { createScope, defineComponent } from '../src/index';
import { z } from 'zod';
it('contains component exceptions and refuses native resource and string events', () => {
  const bad = defineComponent({
    name: 'Bad',
    props: {},
    component: () => {
      throw Error('private detail');
    },
  });
  const screen = render(
    <StreamRenderer
      components={[bad]}
      content={
        '<Bad/><p>survives</p><button onClick="x" formaction="url">safe</button><img src="bad"/><iframe></iframe>'
      }
    />,
  );
  expect(screen.getByText('survives')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toContain('Bad failed');
  expect(
    screen.container.querySelector('img,iframe,[formaction],[onclick]'),
  ).toBeNull();
  expect(screen.getByRole('button').getAttribute('type')).toBe('button');
  screen.unmount();
});

it('renders boolean attributes, signed number literals and non-tag < in text', () => {
  const meter = defineComponent({
    name: 'Meter',
    props: { active: z.boolean(), min: z.number() },
    component: ({ active, min }) => (
      <output>
        {String(active)}:{min}
      </output>
    ),
  });
  const screen = render(
    <StreamRenderer
      components={[meter]}
      content="<p>x < 5</p><button disabled>Wait</button><Meter active min={-10} />"
    />,
  );
  expect(screen.getByText('x < 5')).toBeTruthy();
  expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
  expect(screen.container.querySelector('output')?.textContent).toBe(
    'true:-10',
  );
  screen.unmount();
});

it('validates optional maxWorkers on createScope', () => {
  expect(() => createScope({ maxWorkers: 0 })).toThrow('Invalid maxWorkers');
  expect(() => createScope({ maxWorkers: -1 })).toThrow('Invalid maxWorkers');
  expect(() => createScope({ maxWorkers: 1.5 })).toThrow('Invalid maxWorkers');
  expect(() => createScope({ maxWorkers: Number.NaN })).toThrow(
    'Invalid maxWorkers',
  );
  const unlimited = createScope();
  const explicitInfinity = createScope({ maxWorkers: Infinity });
  const capped = createScope({ maxWorkers: 2 });
  unlimited.dispose();
  explicitInfinity.dispose();
  capped.dispose();
});
