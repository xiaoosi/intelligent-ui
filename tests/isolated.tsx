import React from 'react';
import { createRoot } from 'react-dom/client';
import { z } from 'zod';
import { createScope, defineAction, StreamRenderer } from '../dist/index.js';
const read = defineAction({
  name: 'read',
  input: z.number(),
  output: z.number(),
  handler: (x) => x + 1,
});
const actionSource = `<script>
 const result=signal("pending")
 async function run(){
  try { result.value=await actions.read(9) }
  catch(e){result.value=e.message}
 }
</script><button onClick={run}>read</button><strong>{result.value}</strong>`;
const root = createRoot(document.getElementById('root')!);
const blocks = [
  actionSource,
  actionSource,
  '<p>retained</p><script>function loop(){while(true){}} const x=loop()</script>',
  '<script>async function flood(){for(let i=0;i<400;i++){await 1}} const f=flood()</script>',
].map((content, i) => {
  const scope = createScope({ actions: i === 0 ? [read] : [] });
  scope.update({ blockId: 'x', content, streaming: false });
  return (
    <section key={i}>
      <StreamRenderer scope={scope} blockId="x" />
    </section>
  );
});
root.render(<>{blocks}</>);
