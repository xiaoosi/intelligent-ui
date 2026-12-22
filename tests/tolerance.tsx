import React, { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { z } from 'zod';
import { createScope, defineAction, StreamRenderer } from '../dist/index.js';

declare global {
  interface Window {
    quietWorkersReady?: boolean;
    mountQuiz?: () => void;
    testMaxWorkers?: () => string[];
  }
}

const quiet = createScope();
quiet.update({
  blockId: 'a',
  content:
    '<p>x < 5</p><button disabled>off</button><span data-x={-180}>ok</span>',
  streaming: false,
});
window.quietWorkersReady = true;

const doubleAction = defineAction({
  name: 'double',
  input: z.number(),
  output: z.number(),
  handler: (n) => n * 2,
});

function App() {
  const [done, setDone] = useState(false);
  const first =
    '<button onClick={() => answer.value = "goes"}>goes</button><p role="status">{answer.value ?? ""}</p>';
  const last =
    '<script>const answer = signal(""); const doubled = signal(0); const parsed = computed(() => parseInt("40", 10) + new Set([1, 2]).size); async function runDouble() { doubled.value = await actions.double(21) }</script><strong>{parsed.value}</strong><button onClick={runDouble}>double</button><em>{doubled.value}</em>';
  return (
    <>
      <StreamRenderer
        content={done ? first + last : first}
        streaming={!done}
        actions={[doubleAction]}
      />
      <button onClick={() => setDone(true)}>finish</button>
    </>
  );
}

let appRoot: Root | undefined;
window.mountQuiz = () => {
  appRoot = createRoot(document.getElementById('root')!);
  appRoot.render(<App />);
};

window.testMaxWorkers = () => {
  appRoot?.unmount();
  const errors: string[] = [];
  const s1 = createScope({
    maxWorkers: 2,
    onError: (e) => errors.push(e.message),
  });
  const s2 = createScope({
    maxWorkers: 2,
    onError: (e) => errors.push(e.message),
  });
  const s3 = createScope({
    maxWorkers: 2,
    onError: (e) => errors.push(e.message),
  });
  const script = '<script>const a = signal(1)</script>';
  s1.update({ blockId: 'a', content: script, streaming: false });
  s2.update({ blockId: 'a', content: script, streaming: false });
  s3.update({ blockId: 'a', content: script, streaming: false });
  const unlimited = createScope({
    onError: (e) => errors.push('unlimited:' + e.message),
  });
  unlimited.update({ blockId: 'a', content: script, streaming: false });
  s1.dispose();
  s2.dispose();
  s3.dispose();
  const s4 = createScope({
    maxWorkers: 2,
    onError: (e) => errors.push('s4:' + e.message),
  });
  s4.update({ blockId: 'a', content: script, streaming: false });
  s4.dispose();
  unlimited.dispose();
  quiet.dispose();
  return errors;
};
