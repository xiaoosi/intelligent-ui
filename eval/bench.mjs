import { build } from 'esbuild';
import { chromium } from '@playwright/test';
const code = await build({
  stdin: {
    contents: `
import {createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {z} from 'zod'
import {createScope,defineComponent,StreamRenderer} from './dist/index.js'
let count=0
const components=[
 defineComponent({name:'Label',props:{},component:()=>{count++;return h('b',null,'fixed')}}),
 defineComponent({name:'Chart',props:{data:z.array(z.number()).default([])},component:({data})=>h('output',null,data.length)})]
window.run=n=>{
 count=0
 const el=document.createElement('div')
 document.body.appendChild(el)
 const root=createRoot(el)
 const scope=createScope({components})
 flushSync(()=>root.render(h(StreamRenderer,{scope,blockId:'a'})))
 let content='<Label/><Chart><data>'
 const start=performance.now()
 for(let i=0;i<n;i++){
 content+='<item>'+i+'</item>'
 flushSync(()=>scope.update({blockId:'a',content,streaming:true}))
 }
 const ms=performance.now()-start
 if(el.querySelector('output')?.textContent!==String(n))throw Error('Expected '+n+' points')
 root.unmount();scope.dispose();el.remove()
 return {ms,count}
}
`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  minify: true,
  format: 'esm',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({
    type: 'module',
    content: code.outputFiles[0].text,
  });
  await page.waitForFunction(() => !!window.run);
  console.log(browser.version(), process.arch);
  for (const n of [100, 300, 600, 900]) {
    const runs = await page.evaluate((n) => {
      window.run(n);
      return Array.from({ length: 7 }, () => window.run(n));
    }, n);
    console.log(
      n,
      'points, median ms',
      runs
        .map((r) => r.ms)
        .sort((a, b) => a - b)[3]
        .toFixed(1),
      'sibling renders',
      runs[0].count,
    );
  }
} finally {
  await browser.close();
}
