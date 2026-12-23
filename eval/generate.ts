import { mkdir, writeFile } from 'node:fs/promises';
import OpenAI from 'openai';
import { generatePrompt } from '../dist/index.js';
import { catalog } from './catalog';
import { tasks } from './tasks';

const model = process.env.MODEL_NAME ?? '';
const baseURL = process.env.MODEL_BASE_URL;
const apiKey = process.env.MODEL_API_KEY;
if (!model || !baseURL || !apiKey)
  throw Error('Set MODEL_NAME, MODEL_BASE_URL and MODEL_API_KEY');
const client = new OpenAI({ apiKey, baseURL, maxRetries: 0, timeout: 90000 });
const prompt = generatePrompt(catalog).text;
const dir = process.argv[2] ?? 'test-results/generation';
const maxTokens = Number(process.env.MAX_TOKENS ?? 8192);
const ids = process.env.TASK_IDS?.split(',');
const queue = tasks.filter((t) => !ids || ids.includes(t.id));
if (!queue.length || queue.length !== (ids?.length ?? tasks.length))
  throw Error('Invalid TASK_IDS');
if (!Number.isInteger(maxTokens) || maxTokens <= 0)
  throw Error('Invalid MAX_TOKENS');
await mkdir(dir, { recursive: true });
await writeFile(dir + '/prompt.txt', prompt, { flag: 'wx' });
await writeFile(dir + '/tasks.json', JSON.stringify(queue), { flag: 'wx' });
async function run() {
  while (queue.length) {
    const task = queue.shift()!;
    const start = performance.now();
    const chunks: { ms: number; text: string }[] = [];
    let usage,
      finish: string | null = null,
      error: string | undefined;
    try {
      const stream = await client.chat.completions.create({
        model,
        stream: true,
        stream_options: { include_usage: true },
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: task.request },
        ],
      });
      for await (const chunk of stream) {
        if (chunk.usage) usage = chunk.usage;
        const choice = chunk.choices[0];
        if (choice?.delta.content)
          chunks.push({
            ms: Math.round(performance.now() - start),
            text: choice.delta.content,
          });
        if (choice?.finish_reason) finish = choice.finish_reason;
      }
    } catch (e) {
      error = e instanceof OpenAI.APIError ? 'HTTP ' + e.status : 'transport';
      if (!chunks.length) queue.length = 0;
    }
    const ms = Math.round(performance.now() - start);
    await writeFile(
      dir + '/' + task.id + '.json',
      JSON.stringify({
        model,
        maxTokens,
        task,
        ms,
        finish,
        error,
        usage,
        chunks,
      }),
      { flag: 'wx' },
    );
    console.log(
      task.id,
      error ?? finish,
      ms,
      chunks.length,
      usage?.total_tokens,
    );
    if (error) process.exitCode = 1;
  }
}
await runFirst();
async function runFirst() {
  // Fail fast on a bad key before starting concurrent requests.
  const first = queue.splice(1);
  await run();
  if (process.exitCode) return;
  queue.push(...first);
  await Promise.all([run(), run(), run()]);
}
