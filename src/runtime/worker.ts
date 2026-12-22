import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import type { Reply } from '../actions';
import type { Plan } from '../compiler';

declare const GUEST_SOURCE: string;
export type Request =
  Reply | Plan | { kind: 'dispatch'; id: string; args: unknown[] };
async function start() {
  const engine = await newQuickJSWASMModuleFromVariant(variant);
  const vm = engine.newContext();
  vm.runtime.setMemoryLimit(16 * 1024 * 1024);
  vm.runtime.setMaxStackSize(512 * 1024);
  let deadline = performance.now() + 1000;
  vm.runtime.setInterruptHandler(() => performance.now() > deadline);
  const api = vm.unwrapResult(
    vm.evalCode('(function(){' + GUEST_SOURCE + '\nreturn guest})()'),
  );
  const receive = vm.getProp(api, 'receive');
  const drain = vm.getProp(api, 'drain');
  api.dispose();
  return (group: Request[]) => {
    deadline = performance.now() + 50;
    for (const msg of group) {
      const code = !('code' in msg)
        ? vm.undefined
        : vm.unwrapResult(vm.evalCode(msg.code));
      try {
        const input = vm.newString(JSON.stringify(msg));
        try {
          vm.unwrapResult(
            vm.callFunction(receive, vm.undefined, input, code),
          ).dispose();
          if (vm.runtime.hasPendingJob()) {
            const jobs = vm.runtime.executePendingJobs(128);
            if (jobs.error) {
              jobs.error.dispose();
              throw Error('Pending job failed');
            }
            if (vm.runtime.hasPendingJob())
              throw Error('Async job quota exceeded');
          }
        } finally {
          input.dispose();
        }
      } finally {
        if (code !== vm.undefined) code.dispose();
      }
    }
    const result = vm.unwrapResult(vm.callFunction(drain, vm.undefined));
    try {
      const json = vm.getString(result);
      if (new TextEncoder().encode(json).length > 65536)
        throw Error('Patch exceeds budget');
      return JSON.parse(json);
    } finally {
      result.dispose();
    }
  };
}
const ready = start();
self.onmessage = async ({
  data,
}: MessageEvent<{ seq: number; group: Request[] }>) => {
  try {
    const run = await ready;
    self.postMessage({ ...run(data.group), seq: data.seq });
  } catch (e) {
    self.postMessage({ seq: data.seq, error: String(e).slice(0, 500) });
  }
};
