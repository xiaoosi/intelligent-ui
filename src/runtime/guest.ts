// Bundled separately and evaluated exclusively inside QuickJS.
import {
  signal,
  computed,
  effect,
  batch,
  type Signal,
} from '@preact/signals-core';
import type { Plan } from '../compiler';

import type { Call } from '../actions';
let requestId = 0;
let calls: Call[] = [];
const awaiting = new Map<
  number,
  { resolve: (v: unknown) => void; reject: (e: Error) => void }
>();
const actions = new Proxy(Object.create(null), {
  get(_, name) {
    if (typeof name !== 'string' || name === 'then') return;
    return (input: unknown) =>
      new Promise((resolve, reject) => {
        if (awaiting.size >= 16) throw Error('ACTION_BUSY');
        const id = ++requestId;
        calls.push({ id, name, input });
        awaiting.set(id, { resolve, reject });
      });
  },
});
interface Slot {
  value: Signal<unknown>;
  declared: boolean;
  writable: boolean;
  dirty: boolean;
}
const symbols = new Map<string, Slot>();
function slot(name: string) {
  let item = symbols.get(name);
  if (!item) {
    item = {
      value: signal<unknown>(undefined),
      declared: false,
      writable: false,
      dirty: false,
    };
    symbols.set(name, item);
  }
  return item;
}
const events = new Map<string, { handler: Function; target?: string }>();
const changes = new Map<string, unknown>();
function install(plan: Plan, fn: Function) {
  if (plan.kind === 'script') {
    const names = plan.names!;
    for (const name of names)
      if (slot(name).declared) throw Error('Duplicate declaration: ' + name);
    const imports = plan.refs.map((name) => {
      if (name === 'actions') return actions;
      const item = slot(name);
      if (!item.declared) throw Error('UNBOUND_IDENTIFIER: ' + name);
      return item.value.peek();
    });
    const cells = new Map<string, Signal>();
    function init(name: string, value: unknown) {
      const item = slot(name);
      const cell = item.writable
        ? (item.value.peek() as Signal)
        : signal(undefined);
      if (!item.dirty) cell.value = value;
      cells.set(name, cell);
      return cell;
    }
    batch(() => {
      const exports = fn(init, computed, ...imports);
      names.forEach((name, i) => {
        const item = slot(name);
        if (item.writable && !cells.has(name))
          throw Error('Expected writable signal: ' + name);
        item.declared = true;
        item.value.value = exports[i];
      });
    });
    return;
  }
  if (plan.target) {
    const item = slot(plan.target);
    if (!item.declared && !item.writable) {
      item.writable = true;
      item.value.value = signal(undefined);
    }
  }
  effect(() => {
    const args = plan.refs.map((n) =>
      n === 'actions' ? actions : slot(n).value.value,
    );
    if (args.some((v) => v === undefined)) return;
    const value = fn(...args);
    if (plan.kind === 'event') {
      if (typeof value !== 'function') throw Error('Expected a callback');
      events.set(plan.id, { handler: value, target: plan.target });
      changes.set(plan.id, true);
    } else if (value !== undefined) changes.set(plan.id, value);
  });
}

export function receive(input: string, fn: Function) {
  const msg = JSON.parse(input);
  if (msg.kind === 'reply') {
    const promise = awaiting.get(msg.id);
    if (!promise) throw Error('Unknown reply');
    awaiting.delete(msg.id);
    if (msg.error) promise.reject(Error(msg.error));
    else promise.resolve(msg.value);
  } else if (msg.kind === 'dispatch') {
    const e = events.get(msg.id);
    if (!e) throw Error('Unknown event');
    if (e.target) slot(e.target).dirty = true;
    const returned = batch(() => e.handler(...msg.args));
    if (returned instanceof Promise)
      returned.catch(() => {
        issues.push('Async event failed');
      });
  } else install(msg, fn);
}
const issues: string[] = [];
export function drain() {
  const out = JSON.stringify({ updates: [...changes], calls, issues });
  calls = [];
  issues.length = 0;
  changes.clear();
  return out;
}
