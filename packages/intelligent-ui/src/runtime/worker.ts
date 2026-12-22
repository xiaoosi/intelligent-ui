import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import type { Plan } from '../compiler';

declare const GUEST_SOURCE: string;
export type Request = Plan | { kind: 'dispatch'; id: string; args: unknown[] };
async function start() {
  const engine = await newQuickJSWASMModuleFromVariant(variant);
  const vm = engine.newContext();
  vm.runtime.setMemoryLimit(16 * 1024 * 1024);
  vm.runtime.setMaxStackSize(512 * 1024);
  let deadline = performance.now() + 1000;
  vm.runtime.setInterruptHandler(() => performance.now() > deadline);
  const receive = vm.unwrapResult(
    vm.evalCode(GUEST_SOURCE + '\nguest.receive'),
  );
  return (msg: Request) => {
    deadline = performance.now() + 50;
    const code =
      msg.kind === 'dispatch'
        ? vm.undefined
        : vm.unwrapResult(vm.evalCode(msg.code));
    try {
      const input = vm.newString(JSON.stringify(msg));
      try {
        const result = vm.unwrapResult(
          vm.callFunction(receive, vm.undefined, input, code),
        );
        try {
          const json = vm.getString(result);
          if (json.length > 65536) throw Error('Patch exceeds budget');
          return JSON.parse(json);
        } finally {
          result.dispose();
        }
      } finally {
        input.dispose();
      }
    } finally {
      if (code !== vm.undefined) code.dispose();
    }
  };
}
const ready = start();
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    const run = await ready;
    self.postMessage({ updates: run(data) });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
