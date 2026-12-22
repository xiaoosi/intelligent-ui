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
