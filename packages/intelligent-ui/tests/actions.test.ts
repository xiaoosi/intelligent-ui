import { it, expect, vi } from 'vitest';
import { z } from 'zod';
import { Actions, defineAction, type Reply } from '../src/actions';
const create = (handler: (n: number) => number | Promise<number>) =>
  defineAction({
    name: 'load',
    input: z.number(),
    output: z.number().positive(),
    handler,
  });
it('checks both directions and never exposes business exceptions', async () => {
  const replies: Reply[] = [];
  const handler = vi.fn((n: number) => {
    if (n === 3) throw Error('private text');
    return n;
  });
  const a = new Actions([create(handler)], (r) => replies.push(r));
  a.call({ id: 1, name: 'other', input: 1 });
  a.call({ id: 2, name: 'load', input: 'bad' });
  a.call({ id: 3, name: 'load', input: -2 });
  a.call({ id: 4, name: 'load', input: 3 });
  a.call({ id: 5, name: 'load', input: 5 });
  await vi.waitFor(() => expect(replies.length).toBe(5));
  expect(handler).toHaveBeenCalledTimes(3);
  expect(replies.map((r) => r.error ?? r.value)).toEqual([
    'ACTION_NOT_REGISTERED',
    'INVALID_INPUT',
    'INVALID_OUTPUT',
    'ACTION_FAILED',
    5,
  ]);
  expect(() => a.call({ id: 5, name: 'load', input: 3 })).toThrow('sequence');
});
it('aborts in-flight work and drops late replies', async () => {
  let signal: AbortSignal | undefined;
  let complete!: (n: number) => void;
  const send = vi.fn();
  const a = new Actions(
    [
      defineAction({
        name: 'load',
        input: z.number(),
        output: z.number(),
        handler(_, ctx) {
          signal = ctx.abortSignal;
          return new Promise<number>((done) => (complete = done));
        },
      }),
    ],
    send,
  );
  a.call({ id: 1, name: 'load', input: 3 });
  await Promise.resolve();
  a.dispose();
  expect(signal?.aborted).toBe(true);
  complete(42);
  await new Promise((done) => setTimeout(done, 5));
  expect(send).not.toHaveBeenCalled();
});
it('times out a handler even when it ignores abort', async () => {
  const send = vi.fn();
  const a = new Actions(
    [create(() => new Promise(() => {}))],
    send,
    undefined,
    10,
  );
  a.call({ id: 1, name: 'load', input: 3 });
  await vi.waitFor(() =>
    expect(send).toHaveBeenCalledWith({
      kind: 'reply',
      id: 1,
      error: 'ACTION_TIMEOUT',
    }),
  );
});
it('limits concurrent requests and refuses oversized inputs before calling the handler', async () => {
  const handler = vi.fn(() => new Promise<number>(() => {}));
  const send = vi.fn();
  const a = new Actions(
    [
      defineAction({
        name: 'load',
        input: z.string(),
        output: z.number(),
        handler,
      }),
    ],
    send,
  );
  a.call({ id: 1, name: 'load', input: '界'.repeat(25000) });
  for (let id = 2; id <= 10; id++) a.call({ id, name: 'load', input: 'ok' });
  await Promise.resolve();
  expect(handler).toHaveBeenCalledTimes(8);
  expect(send.mock.calls.map(([r]) => r.error)).toEqual([
    'INVALID_INPUT',
    'ACTION_BUSY',
  ]);
  a.dispose();
});
