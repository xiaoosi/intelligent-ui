import type { Action } from './actions';
import { z } from 'zod';
import type { Definition } from './definitions';
import { htmlTags } from './tags';

export interface GeneratedPrompt {
  /** Full assembled system prompt ready to send to any LLM. */
  text: string;
  /** Output format, allowed HTML tags, attributes, and styling rules. */
  markup: string;
  /** Streaming `<item>` array prop rules (empty when no component has array props). */
  arrays: string;
  /** Signals, computed, `<script>`, pre-declaration setters, and action rules. */
  reactivity: string;
  /** Streaming-first example with UI before `<script>`. */
  example: string;
  /** Registered components NDJSON catalog section. */
  components: string;
  /** Registered host actions NDJSON section (empty when no actions are registered). */
  actions: string;
  toString(): string;
}

function schema(field: z.ZodType) {
  const { $schema, ...json } = z.toJSONSchema(field, { io: 'input' });
  return json;
}

function containsArray(field: z.ZodType, depth = 0): boolean {
  if (depth > 12) return false;
  if (
    field instanceof z.ZodOptional ||
    field instanceof z.ZodDefault ||
    field instanceof z.ZodNullable
  )
    return containsArray(field.unwrap() as z.ZodType, depth + 1);
  if (field instanceof z.ZodArray) return true;
  if (field instanceof z.ZodObject)
    return Object.values(field.shape).some((v) =>
      containsArray(v as z.ZodType, depth + 1),
    );
  return false;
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
  if (field instanceof z.ZodUnion)
    return sample(field.options[0] as z.ZodType, depth + 1);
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
): GeneratedPrompt {
  const names = new Set<string>();
  let hasArrays = false;
  const catalog = components.map((c) => {
    if (names.has(c.name)) throw Error('Duplicate component: ' + c.name);
    names.add(c.name);
    if (containsArray(c.data)) hasArrays = true;
    const body = sample(c.data);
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

  const markup = [
    '## Output Format & Markup',
    '- Return only streaming UI markup: no Markdown fences, comments, imports, fragments (<>), or document wrapper. Close every tag.',
    '- Use only registered components and these built-in HTML layout tags: ' +
      htmlTags +
      '.',
    '- Native HTML attributes: class, className, object style (e.g. style={ { color: "red" } }; no CSS strings or <style> tags), title, role, aria-label, disabled. Native <button> supports onClick.',
    '- Props: quoted strings, boolean shorthand (e.g. disabled), and {JS expressions} for numbers or dynamic values (e.g. min={-180}). Only JavaScript goes inside braces; never return JSX from callbacks such as .map(). Pass each prop once (as an attribute or a child tag).',
  ].join('\n');

  const arrays = hasArrays
    ? [
        '## Streaming Array Props (<item>)',
        '- For array props, follow the component `structure` example: write the prop name as a child tag inside the component and repeat <item> for each entry so items render as they stream.',
        '- Output provided data directly as <item> tags rather than simulating streaming with timers or wrappers. Use <item>{expression}</item> for reactive data points, or pass a computed array expression when derived from signals.',
      ].join('\n')
    : '';

  const reactivity = [
    '## Reactivity & <script>',
    '- Output UI before <script> so controls render and accept input as soon as they arrive.',
    actions.length
      ? '- Inside <script>, use only top-level const declarations and named functions (including async functions).'
      : '- Inside <script>, use only top-level const declarations and named synchronous functions.',
    '- Built-ins: signal, computed, Math, Number, Boolean, String, Array, Object, JSON, Date, RegExp, Map, Set, Promise, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent. No browser DOM, network, timers, modules, or React hooks.',
    '- Read signals and computed values via .value. Scripts share one scope; declare every dependency BEFORE use (even inside functions) and never redeclare.',
    '- Pre-declaration interaction: UI may reference signals before <script> arrives using literal defaults ({x.value ?? 2}) and direct setters (onChange={v => x.value = v} or onClick={() => choice.value = "a"}); user edits are preserved when signal(...) arrives. Named callbacks activate after <script> executes.',
    '- Event schemas below describe positional callback arguments, not DOM events.',
    ...(actions.length
      ? [
          '- Host actions: call registered actions inside async functions with await actions.<name>(input) wrapped in try/catch.',
        ]
      : []),
  ].join('\n');

  const example = [
    '## Example',
    '<p>Total: {total.value ?? 6}</p>',
    '<button onClick={() => x.value = 10}>Set 10</button>',
    '<script>',
    '  const x = signal(2)',
    '  const total = computed(() => x.value * 3)',
    '</script>',
  ].join('\n');

  const componentsSection = [
    '## Registered Components (one JSON object per line)',
    ...catalog,
  ].join('\n');

  const actionsSection = actions.length
    ? [
        '## Registered Host Actions (one JSON object per line)',
        ...actions.map((a) =>
          JSON.stringify({
            action: a.name,
            description: a.description,
            input: schema(a.input),
            output: schema(a.output),
          }),
        ),
      ].join('\n')
    : '';

  const text = [
    markup,
    arrays,
    reactivity,
    example,
    componentsSection,
    actionsSection,
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    text,
    markup,
    arrays,
    reactivity,
    example,
    components: componentsSection,
    actions: actionsSection,
    toString: () => text,
  };
}
