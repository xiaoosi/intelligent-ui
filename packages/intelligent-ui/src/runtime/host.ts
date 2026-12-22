import type { Call } from '../actions';
import type { Request } from './worker';

// One in-flight command per scope, with a separate cold-start budget.
export class Host {
  private worker: Worker;
  private timer?: ReturnType<typeof setTimeout>;
  private queue: Request[] = [];
  private busy = false;
  private warm = false;
  constructor(
    private patch: (
      updates: [string, unknown][],
      calls: Call[],
      issues: string[],
    ) => void,
    private fail: (e: Error) => void,
  ) {
    this.worker = new Worker(new URL('./worker.js', import.meta.url), {
      type: 'module',
    });
    this.worker.onerror = (e) => fail(Error(e.message || 'Worker error'));
    this.worker.onmessage = ({ data }) => {
      clearTimeout(this.timer);
      try {
        if (data.error) throw Error(data.error);
        if (
          !Array.isArray(data.updates) ||
          !Array.isArray(data.calls) ||
          !Array.isArray(data.issues) ||
          data.updates.length > 2048 ||
          data.calls.length > 16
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
  private pump() {
    if (this.busy || !this.queue.length) return;
    this.busy = true;
    this.timer = setTimeout(
      () => this.fail(Error('Runtime timed out')),
      this.warm ? 1500 : 12000,
    );
    this.worker.postMessage(this.queue.shift()!);
  }
  dispose() {
    clearTimeout(this.timer);
    this.worker.terminate();
    this.queue = [];
  }
}
