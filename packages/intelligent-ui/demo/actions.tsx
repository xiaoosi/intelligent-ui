import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { createScope, defineAction, StreamRenderer } from '../dist/index.js';

const readQuote = defineAction({
  name: 'readQuote',
  description: 'Calculate a sample total with a volume discount',
  input: z.strictObject({ quantity: z.number().int().min(1).max(50) }),
  output: z.strictObject({ total: z.number() }),
  handler: async ({ quantity }, { abortSignal }) => {
    await new Promise<void>((done) => setTimeout(done, 350));
    abortSignal.throwIfAborted();
    return { total: quantity * (quantity >= 10 ? 16 : 20) };
  },
});
const source = `<section>
  <h2>批量采购报价</h2>
  <p>每件 20 元，满 10 件每件 16 元。</p>
  <script>
    const qty = signal(5)
    const status = signal("点击查询报价")
    const request = signal(0)
    function select(n) {
      request.value++
      qty.value = n
      status.value = "点击查询报价"
    }
    async function quote() {
      const id = ++request.value
      status.value = "正在查询…"
      try {
        const result = await actions.readQuote({
          quantity: qty.value
        })
        if (id !== request.value) return
        status.value = result.total + " 元"
      } catch (e) {
        if (id !== request.value) return
        status.value = "查询失败"
      }
    }
  </script>
  <p>数量：{qty.value} 件</p>
  <button onClick={() => select(5)}>5 件</button>
  <button onClick={() => select(12)}>12 件</button>
  <button class="primary" onClick={quote}>查询报价</button>
  <br/><br/><article><strong>{status.value}</strong></article>
</section>`;
export function ActionsDemo() {
  const [scope] = useState(() => createScope({ actions: [readQuote] }));
  useEffect(() => {
    scope.update({ blockId: 'quote', content: source, streaming: false });
    scope.finish();
    return () => scope.dispose();
  }, [scope]);
  return (
    <main>
      <header>
        <b>✳ Intelligent UI</b>
        <a href="?chart">流式折线图 ↗</a>
      </header>
      <h1>让界面调用宿主能力。</h1>
      <div className="grid">
        <div className="preview">
          <label>宿主模拟接口</label> 本地报价
          <StreamRenderer scope={scope} blockId="quote" />
        </div>
        <div className="code">
          <label>模型输出</label>
          <pre>{source}</pre>
        </div>
      </div>
    </main>
  );
}
