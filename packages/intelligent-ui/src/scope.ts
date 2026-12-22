import { Compiler, type Plan } from './compiler';
import { Host } from './runtime/host';

class Block {
  readonly compiler: Compiler;
  content = '';
  closed = false;
  version = 0;
  values = new Map<string, unknown>();
  events = new Set<string>();
  private listeners = new Set<() => void>();
  constructor(prefix: string, install: (plan: Plan) => void) {
    this.compiler = new Compiler(prefix, install);
  }
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  snapshot = () => this.version;
  notify() {
    this.version++;
    for (const fn of this.listeners) fn();
  }
}

export interface Update {
  blockId: string;
  content: string;
  streaming: boolean;
}
export class Scope {
  private host?: Host;
  private blocks = new Map<string, Block>();
  private bindings = new Map<string, Block>();
  private bytes = 0;
  private disposed = false;
  private finished = false;
  error?: Error;
  constructor(private onError?: (e: Error) => void) {}
  get(id: string) {
    let b = this.blocks.get(id);
    if (!b) {
      const block: Block = new Block(String(this.blocks.size), (plan) =>
        this.install(block, plan),
      );
      this.blocks.set(id, block);
      b = block;
    }
    return b;
  }
  private fail = (e: Error) => {
    if (this.disposed || this.error) return;
    this.error = e;
    this.host?.dispose();
    for (const b of this.blocks.values()) b.notify();
    this.onError?.(e);
  };
  private install(block: Block, plan: Plan) {
    if (plan.kind !== 'script') {
      this.bindings.set(plan.id, block);
      if (plan.kind === 'event') block.events.add(plan.id);
    }
    this.host ??= new Host((id, value) => {
      if (this.disposed || this.error) return;
      const owner = this.bindings.get(id);
      if (!owner) throw Error('Unknown binding');
      owner.values.set(id, value);
      owner.notify();
    }, this.fail);
    this.host.send(plan);
  }
  update({ blockId, content, streaming }: Update) {
    if (this.disposed || this.error) return;
    const b = this.get(blockId);
    if (
      content === b.content &&
      ((!b.closed && streaming) || (b.closed && !streaming))
    )
      return;
    if (b.closed || this.finished || !content.startsWith(b.content))
      throw Error('Use a new scope for replacement content');
    const suffix = content.slice(b.content.length);
    try {
      this.bytes += new TextEncoder().encode(suffix).length;
      if (this.bytes > 131072) throw Error('Scope exceeds 128 KiB');
      b.compiler.write(suffix);
      b.content = content;
      if (!streaming) {
        b.compiler.finish();
        b.closed = true;
      }
      b.notify();
    } catch (e) {
      this.fail(e as Error);
    }
  }
  dispatch(id: string, args: unknown[]) {
    if (this.error || this.disposed) return;
    const b = this.bindings.get(id);
    if (!b?.events.has(id) || b.values.get(id) !== true) return;
    try {
      const payload = JSON.stringify(args);
      if (payload.length > 65536) throw Error('Event exceeds budget');
      this.host?.send({ kind: 'dispatch', id, args: JSON.parse(payload) });
    } catch (e) {
      this.fail(e as Error);
    }
  }
  finish() {
    for (const [blockId, b] of this.blocks)
      if (!b.closed)
        this.update({ blockId, content: b.content, streaming: false });
    this.finished = true;
  }
  dispose() {
    this.disposed = true;
    this.host?.dispose();
    this.bindings.clear();
    this.blocks.clear();
  }
}
export function createScope(
  options: { onError?: (error: Error) => void } = {},
) {
  return new Scope(options.onError);
}
