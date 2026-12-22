import type { Action } from './actions';
import { z } from 'zod';
import type { Definition } from './definitions';
import { htmlTags } from './tags';

function schema(field: z.ZodType) {
  const { $schema, ...json } = z.toJSONSchema(field, { io: 'input' });
  return json;
}

// Structural examples only: do not invent values for application-specific refinements.
function sample(field: z.ZodType, depth = 0): string | undefined {
  if (depth > 12) return;
  if (
    field instanceof z.ZodOptional ||
    field instanceof z.ZodDefault ||
    field instanceof z.ZodNullable
  )
    return sample(field.unwrap() as z.ZodType, depth + 1);
  if (field instanceof z.ZodString) return 'A';
  if (field instanceof z.ZodNumber) return '1';
  if (field instanceof z.ZodBoolean) return 'true';
  if (field instanceof z.ZodArray) {
    const item = sample(field.element as z.ZodType, depth + 1);
    if (item !== undefined) return '<item>' + item + '</item>';
  }
  if (field instanceof z.ZodObject) {
    const fields = [];
    for (const [key, value] of Object.entries(field.shape)) {
      const node = sample(value as z.ZodType, depth + 1);
      if (node === undefined) return;
      fields.push('<' + key + '>' + node + '</' + key + '>');
    }
    return fields.join('');
  }
}

export function generatePrompt(
  components: readonly Definition[],
  actions: readonly Action[] = [],
): string {
  const names = new Set<string>();
  const catalog = components.map((c) => {
    if (names.has(c.name)) throw Error('Duplicate component: ' + c.name);
    names.add(c.name);
    const body = c.events.size ? undefined : sample(c.data);
    const structure = body?.includes('<item>')
      ? '<' + c.name + '>' + body + '</' + c.name + '>'
      : undefined;
    return JSON.stringify({
      name: c.name,
      structure,
      description: c.description,
      props: schema(c.data),
      events: Object.fromEntries(
        [...c.events].map(([key, args]) => [key, args.map(schema)]),
      ),
    });
  });
  return [
    'Return only streaming UI markup, no Markdown fences, comments, imports, fragments or document wrapper. Close every tag. Use only the catalog and these layout tags: ' +
      htmlTags +
      '. Native button supports onClick. Avoid CSS.',
    'Use quoted strings, numeric props like min={0}, and {expressions} in text or props. Give each prop once, as an attribute OR a child tag. For array props copy the catalog structure exactly, substituting real data and repeating <item> for each entry. For data provided in the request, output all items directly as tags. Streaming means the renderer shows each item as you write it. Never simulate it with scripts, buttons, timers or extra data wrappers. Put the property tag INSIDE the component. Do not wrap tags in braces or attribute values. Only JavaScript goes in braces.',
    actions.length
      ? 'For interactions use <script> with const declarations and named functions. Use await actions.NAME(input) in async functions with try/catch. No browser APIs, network, imports or React hooks. Dependencies must already be declared.'
      : 'For interactions use <script> blocks containing only top-level const declarations and named synchronous functions. Available: signal, computed, Math, Number, String, Array, Object, JSON. No browser APIs, network, modules, async or React hooks. Scripts share names. Declare every dependency BEFORE use even inside functions. Never redeclare.',
    'Read signals and computed values via .value. Example: <script>const x=signal(2); const total=computed(()=>x.value*3); function reset(){x.value=2}</script><p>{total.value}</p><button onClick={reset}>Reset</button>.',
    'UI alone may precede a declaration. For early input use value={x.value ?? 2} onChange={v => x.value = v} and later <script>const x=signal(2)</script>. Only direct setters work before declaration. Event schemas below describe positional arguments, not DOM events. Use <item>{expression}</item> for a reactive data point.',
    'Registered components, one JSON object per line:',
    ...catalog,
    ...actions.map((a) =>
      JSON.stringify({
        action: a.name,
        description: a.description,
        input: schema(a.input),
        output: schema(a.output),
      }),
    ),
  ].join('\n');
}
