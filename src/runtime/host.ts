import type { Call } from '../actions';
import type { Request } from './worker';

declare const WORKER_PATH: string;
let activeWorkers = 0;
// One in-flight command per scope, with a separate cold-start budget.
export class Host {
  private worker: Worker;
  private timer?: ReturnType<typeof setTimeout>;
  private queue: Request[] = [];
  private disposed = false;
  private busy = false;
  private warm = false;
  constructor(
    private patch: (
      updates: [string, unknown][],
      calls: Call[],
      issues: string[],
    ) => void,
    private fail: (e: Error) => void,
    maxWorkers?: number,
  ) {
    if (maxWorkers !== undefined && activeWorkers >= maxWorkers)
      throw Error('Active worker limit');
    this.worker = new Worker(new URL(WORKER_PATH, import.meta.url), {
      type: 'module',
    });
    activeWorkers++;
    this.worker.onerror = (e) => fail(Error(e.message || 'Worker error'));
    this.worker.onmessage = ({ data }) => {
      if (this.disposed) return;
      clearTimeout(this.timer);
      try {
        if (!this.busy || data.seq !== this.seq)
          throw Error('Unexpected worker response');
        if (data.error) throw Error(data.error);
        if (
          !Array.isArray(data.updates) ||
          !Array.isArray(data.calls) ||
          !Array.isArray(data.issues) ||
          data.updates.length > 2048 ||
          data.calls.length > 16 ||
          data.issues.length > 16 ||
          data.updates.some(
            (u: unknown) =>
              !Array.isArray(u) || u.length !== 2 || typeof u[0] !== 'string',
          )
        )
          throw Error('Malformed response');
        this.patch(data.updates, data.calls, data.issues);
        this.warm = true;
        this.busy = false;
        this.pump();
      } catch (e) {
        fail(e as Error);
      }
    };
  }
  send(msg: Request) {
    if (this.queue.length >= 2048) throw Error('Runtime queue limit');
    this.queue.push(msg);
    this.pump();
  }
  private seq = 0;
  private pump() {
    if (this.busy || !this.queue.length) return;
    this.busy = true;
    this.timer = setTimeout(
      () => this.fail(Error('Runtime timed out')),
      this.warm ? 1500 : 12000,
    );
    // Adjacent bindings share one round trip. Scripts, events and action
    // replies are ordering boundaries and always run on their own.
    const group: Request[] = [];
    const binding = (r: Request) => r.kind === 'value' || r.kind === 'event';
    do {
      group.push(this.queue.shift()!);
    } while (
      group.length < 16 &&
      this.queue.length &&
      binding(group[0]!) &&
      binding(this.queue[0]!)
    );
    this.worker.postMessage({ seq: ++this.seq, group });
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    activeWorkers--;
    clearTimeout(this.timer);
    this.worker.terminate();
    this.queue = [];
  }
}
