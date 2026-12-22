import type { z } from 'zod';

export interface ActionContext {
  abortSignal: AbortSignal;
  userId?: string;
}
export interface Action {
  name: string;
  description?: string;
  input: z.ZodType;
  output: z.ZodType;
  handler: (arg: never, ctx: ActionContext) => unknown;
}
export function defineAction<I extends z.ZodType, O extends z.ZodType>(spec: {
  name: string;
  description?: string;
  input: I;
  output: O;
  handler: (
    arg: z.output<I>,
    ctx: ActionContext,
  ) => z.input<O> | Promise<z.input<O>>;
}): Action {
  if (
    !/^[A-Za-z_$][\w$]*$/.test(spec.name) ||
    ['then', '__proto__', 'constructor', 'prototype'].includes(spec.name)
  )
    throw Error('Invalid action name');
  return Object.freeze({ ...spec });
}
export type Call = { id: number; name: string; input: unknown };
export type Reply = {
  kind: 'reply';
  id: number;
  value?: unknown;
  error?: string;
};

export function wire(value: unknown) {
  const json = JSON.stringify(value, (_, v) => {
    if (
      (typeof v === 'number' && !Number.isFinite(v)) ||
      ['function', 'symbol', 'undefined', 'bigint'].includes(typeof v)
    )
      throw Error('Non-JSON data');
    return v;
  });
  if (new TextEncoder().encode(json).length > 65536)
    throw Error('Payload exceeds budget');
  return JSON.parse(json);
}

export class Actions {
  private registry = new Map<string, Action>();
  private pending = new Map<number, AbortController>();
  private last = 0;
  private closed = false;
  constructor(
    actions: readonly Action[],
    private send: (reply: Reply) => void,
    private userId?: string,
    private timeout = 15000,
  ) {
    for (const action of actions) {
      if (this.registry.has(action.name))
        throw Error('Duplicate action ' + action.name);
      this.registry.set(action.name, action);
    }
  }
  call({ id, name, input }: Call) {
    if (this.closed) return;
    if (
      !Number.isSafeInteger(id) ||
      id !== this.last + 1 ||
      typeof name !== 'string' ||
      id > 256
    )
      throw Error('Invalid action sequence or quota exceeded');
    this.last = id;
    const reject = (error: string) => this.send({ kind: 'reply', id, error });
    const action = this.registry.get(name);
    if (!action) return reject('ACTION_NOT_REGISTERED');
    if (this.pending.size >= 8) return reject('ACTION_BUSY');
    let arg;
    try {
      arg = action.input.parse(wire(input));
    } catch {
      return reject('INVALID_INPUT');
    }
    const controller = new AbortController();
    this.pending.set(id, controller);
    const timer = setTimeout(() => {
      if (!this.pending.delete(id)) return;
      controller.abort();
      reject('ACTION_TIMEOUT');
    }, this.timeout);
    const finish = (reply: Reply) => {
      if (!this.pending.delete(id)) return;
      clearTimeout(timer);
      this.send(reply);
    };
    controller.signal.addEventListener('abort', () => clearTimeout(timer), {
      once: true,
    });
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        return action.handler(arg as never, {
          abortSignal: controller.signal,
          userId: this.userId,
        });
      })
      .then(
        (raw) => {
          if (controller.signal.aborted) return;
          let value;
          try {
            value = wire(action.output.parse(raw));
          } catch {
            return finish({ kind: 'reply', id, error: 'INVALID_OUTPUT' });
          }
          finish({ kind: 'reply', id, value });
        },
        () => finish({ kind: 'reply', id, error: 'ACTION_FAILED' }),
      );
  }
  dispose() {
    this.closed = true;
    for (const controller of this.pending.values()) controller.abort();
    this.pending.clear();
  }
}
