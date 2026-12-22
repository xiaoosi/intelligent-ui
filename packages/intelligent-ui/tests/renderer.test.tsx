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
import { defineComponent } from '../src/index';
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
