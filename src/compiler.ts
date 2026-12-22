import { attach, touch } from './revisions';
import { parse, tokenizer, type Program, type Expression } from 'acorn';
import { analyze } from 'eslint-scope';

const syntax = {
  ecmaVersion: 2024,
  sourceType: 'module',
  ranges: true,
} as const;
const builtins = new Set(
  'Math Number Boolean String JSON Array Object Date RegExp Map Set Promise Error TypeError RangeError parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent undefined Infinity NaN'.split(
    ' ',
  ),
);
export type Plan = {
  id: string;
  kind: 'script' | 'value' | 'event';
  code: string;
  refs: string[];
  names?: string[];
  target?: string;
};
export type Attribute =
  { literal: unknown } | { plan: Plan; fallback?: unknown };
export type Node = {
  id: string;
  tag: string;
  attrs: Map<string, Attribute>;
  children: Node[];
  text?: string;
  closed?: boolean;
};

function inspect(ast: Program) {
  const manager = analyze(ast as Parameters<typeof analyze>[0], syntax);
  const refs = [
    ...new Set(manager.globalScope!.through.map((r) => r.identifier.name)),
  ].filter((n) => !builtins.has(n));
  for (const scope of manager.scopes)
    for (const variable of scope.variables) {
      const first = variable.identifiers[0]?.range?.[0];
      if (first === undefined) continue;
      for (const r of variable.references)
        if ((r.identifier.range?.[0] ?? first) < first)
          throw Error('FORWARD_REFERENCE: ' + variable.name);
    }
  return refs;
}

// Only named signal declarations need an identity transform. No host evaluation.
function script(code: string, id: string): Plan {
  const ast = parse(code, syntax);
  const refs = inspect(ast).filter((n) => n !== 'computed');
  if (code.includes('__uiInit')) throw Error('Reserved name');
  const names: string[] = [];
  const edits: { start: number; end: number; name: string }[] = [];
  for (const stmt of ast.body) {
    if (stmt.type === 'FunctionDeclaration' && stmt.id) {
      names.push(stmt.id.name);
      continue;
    }
    if (stmt.type !== 'VariableDeclaration' || stmt.kind !== 'const')
      throw Error('Expected const or function');
    for (const d of stmt.declarations) {
      if (d.id.type !== 'Identifier') throw Error('Use a named declaration');
      const name = d.id.name;
      names.push(name);
      if (
        d.init?.type === 'CallExpression' &&
        d.init.callee.type === 'Identifier' &&
        d.init.callee.name === 'signal'
      ) {
        if (
          d.init.arguments.length !== 1 ||
          d.init.arguments[0]?.type === 'SpreadElement'
        )
          throw Error('Expected one signal initializer');
        // Preserve grouping parentheses around the initializer.
        const open = tokenizer(
          code.slice(d.init.callee.end),
          syntax,
        ).getToken();
        if (open.type.label !== '(') throw Error('Expected signal(initial)');
        edits.push({
          start: d.init.start,
          end: d.init.callee.end + open.end,
          name,
        });
      }
    }
  }
  if (
    names.some(
      (n) => builtins.has(n) || ['signal', 'computed', 'actions'].includes(n),
    )
  )
    throw Error('Reserved declaration');
  for (const e of edits.reverse())
    code =
      code.slice(0, e.start) +
      '__uiInit(' +
      JSON.stringify(e.name) +
      ',' +
      code.slice(e.end);
  const params = refs.filter((n) => n !== 'signal');
  return {
    kind: 'script',
    id,
    names,
    refs: params,
    code:
      '(function(__uiInit,computed,' +
      params.join(',') +
      '){ "use strict";\n' +
      code +
      '\nreturn [' +
      names.join(',') +
      '] })',
  };
}

function literal(e: Expression) {
  if (
    e.type === 'Literal' &&
    ['number', 'string', 'boolean'].includes(typeof e.value)
  )
    return e.value;
  if (
    e.type === 'UnaryExpression' &&
    (e.operator === '-' || e.operator === '+') &&
    e.argument.type === 'Literal' &&
    typeof e.argument.value === 'number'
  )
    return e.operator === '-' ? -e.argument.value : +e.argument.value;
}
function binding(code: string, id: string, isEvent: boolean): Attribute {
  const ast = parse('(\n' + code + '\n)', syntax);
  const stmt = ast.body[0];
  if (ast.body.length !== 1 || stmt?.type !== 'ExpressionStatement')
    throw Error('Expected expression');
  const expr = stmt.expression;
  if (!isEvent && literal(expr) !== undefined)
    return { literal: literal(expr) };
  const refs = inspect(ast);
  let target: string | undefined;
  if (isEvent) {
    if (expr.type !== 'Identifier' && expr.type !== 'ArrowFunctionExpression')
      throw Error('Expected event handler');
    if (
      expr.type === 'ArrowFunctionExpression' &&
      expr.body.type === 'AssignmentExpression'
    ) {
      const { left, right, operator } = expr.body;
      const arg = expr.params[0];
      if (
        operator === '=' &&
        left.type === 'MemberExpression' &&
        !left.computed &&
        left.object.type === 'Identifier' &&
        left.property.type === 'Identifier' &&
        left.property.name === 'value' &&
        refs.includes(left.object.name) &&
        ((expr.params.length === 1 &&
          arg?.type === 'Identifier' &&
          right.type === 'Identifier' &&
          arg.name === right.name) ||
          (expr.params.length === 0 && literal(right) !== undefined))
      )
        target = left.object.name;
    }
  }
  const fallback =
    expr.type === 'LogicalExpression' && expr.operator === '??'
      ? literal(expr.right)
      : undefined;
  return {
    fallback,
    plan: {
      kind: isEvent ? 'event' : 'value',
      target,
      id,
      refs,
      code:
        '(function(' +
        refs.join(',') +
        '){ "use strict";return (\n' +
        code +
        '\n) })',
    },
  };
}

// Only rescan the pending unit. Acorn handles strings, comments, regexes and template literals.
function brace(s: string, start: number) {
  let depth = 0;
  try {
    for (const t of tokenizer(s.slice(start), syntax)) {
      if (['{', '${'].includes(t.type.label)) depth++;
      if (t.type.label === '}' && --depth === 0) return start + t.end;
    }
  } catch {
    /* unterminated input stays pending until finish */
  }
  return -1;
}
function closeScript(s: string) {
  if (!s.includes('</script>')) return -1;
  try {
    for (const t of tokenizer(s, syntax))
      if (s.startsWith('</script>', t.start)) return t.start;
  } catch {
    /* pending */
  }
  return -1;
}

function openTag(s: string, id: string) {
  const name = /^<([A-Za-z][\w-]*)/.exec(s)?.[1];
  if (!name) return;
  const attrs = new Map<string, Attribute>();
  let i = name.length + 1;
  const space = () => {
    while (/\s/.test(s[i] ?? '')) i++;
  };
  while (i < s.length) {
    space();
    if (i >= s.length) return;
    if (s[i] === '>' || s.startsWith('/>', i)) {
      const closed = s[i] === '/';
      return { name, attrs, closed, end: i + (closed ? 2 : 1) };
    }
    if (s[i] === '/') {
      if (i + 1 === s.length) return;
      throw Error('Invalid tag syntax');
    }
    const key = /^[A-Za-z_][\w-]*/.exec(s.slice(i))?.[0];
    if (!key) throw Error('Invalid tag syntax');
    if (i + key.length === s.length) return;
    if (
      attrs.has(key) ||
      [
        '__proto__',
        'constructor',
        'prototype',
        'key',
        'ref',
        'dangerouslySetInnerHTML',
      ].includes(key)
    )
      throw Error('Invalid attribute ' + key);
    i += key.length;
    space();
    if (i >= s.length) return;
    if (s[i] !== '=') {
      if (s[i] === '>' || s[i] === '/' || /[A-Za-z_]/.test(s[i]!)) {
        attrs.set(key, { literal: true });
        continue;
      }
      throw Error('Invalid tag syntax');
    }
    i++;
    space();
    if (i >= s.length) return;
    const q = s[i];
    if (q === '{') {
      const end = brace(s, i);
      if (end < 0) return;
      attrs.set(
        key,
        binding(s.slice(i + 1, end - 1), id + ':' + key, /^on[A-Z]/.test(key)),
      );
      i = end;
    } else if (q === '"' || q === "'") {
      const end = s.indexOf(q, i + 1);
      if (end < 0) return;
      attrs.set(key, { literal: s.slice(i + 1, end) });
      i = end + 1;
    } else throw Error('Invalid attribute value for ' + key);
  }
}

// One compiler per block. Committed node IDs are stable over every append.
export class Compiler {
  roots: Node[] = [];
  private targets = new Map<string, Node>();
  invalidate(id: string) {
    const node = this.targets.get(id);
    if (node) touch(node);
  }
  private stack: Node[] = [];
  private pending = '';
  private index = 0;
  private size = 0;
  private ended = false;
  constructor(
    private prefix: string,
    private install: (plan: Plan) => void,
  ) {}
  write(chunk: string) {
    if (this.ended) throw Error('Block already closed');
    this.size += new TextEncoder().encode(chunk).length;
    if (this.size > 131072) throw Error('Block exceeds 128 KiB');
    this.pending += chunk;
    while (this.pending) {
      const s = this.pending;
      const id = this.prefix + ':' + this.index;
      const container = this.stack.at(-1);
      const siblings = container?.children ?? this.roots;
      const node: Node = { tag: '', id, attrs: new Map(), children: [] };
      let n = 0;
      if (s.startsWith('</')) {
        const m = /^<\/([A-Za-z][\w-]*)\s*>/.exec(s);
        if (!m) {
          if (/^<\/(?:[A-Za-z][\w-]*\s*)?$/.test(s)) break;
          throw Error('Invalid closing tag');
        }
        const parent = this.stack.pop();
        if (!parent || parent.tag !== m[1])
          throw Error('Unexpected closing tag ' + m[1]);
        parent.closed = true;
        touch(parent);
        this.pending = s.slice(m[0].length);
        continue;
      }
      if (s[0] === '<') {
        if (s.length === 1) break;
        if (!/[A-Za-z]/.test(s[1]!)) {
          const last = siblings.at(-1);
          if (last?.text !== undefined) {
            last.text += '<';
            touch(last);
            this.pending = s.slice(1);
            continue;
          }
          node.text = '<';
          n = 1;
        } else {
          const tag = openTag(s, id);
          if (!tag) break;
          if (tag.name === 'script') {
            if (tag.attrs.size || tag.closed) throw Error('Invalid script tag');
            const body = s.slice(tag.end);
            const end = closeScript(body);
            if (end < 0) break;
            this.install(script(body.slice(0, end), id));
            this.pending = body.slice(end + 9);
            if (++this.index > 2000) throw Error('UI tree limit');
            continue;
          }
          node.tag = tag.name;
          node.closed = tag.closed;
          node.attrs = tag.attrs;
          n = tag.end;
          if (!tag.closed) this.stack.push(node);
        }
      } else if (s[0] === '{') {
        n = brace(s, 0);
        if (n < 0) break;
        node.attrs.set(
          'text',
          binding(
            s.slice(1, n - 1),
            id,
            /^on[A-Z]/.test(this.stack.at(-1)?.tag ?? ''),
          ),
        );
      } else {
        const stop = s.search(/[<{]/);
        n = stop < 0 ? s.length : stop;
        const last = siblings.at(-1);
        if (last?.text !== undefined) {
          last.text += s.slice(0, n);
          touch(last);
          this.pending = s.slice(n);
          continue;
        }
        node.text = s.slice(0, n);
      }
      if (this.stack.length > 64 || ++this.index > 2000)
        throw Error('UI tree limit');
      attach(node, container, siblings.length);
      for (const attr of node.attrs.values())
        if ('plan' in attr) {
          this.targets.set(attr.plan.id, node);
          this.install(attr.plan);
        }
      siblings.push(node);
      this.pending = s.slice(n);
    }
  }
  finish() {
    this.ended = true;
    if (this.pending || this.stack.length) throw Error('Incomplete UI source');
  }
}
