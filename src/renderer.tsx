import { state } from './revisions';
import {
  Component,
  createElement,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { Action } from './actions';
import type { Node } from './compiler';
import type { Definition } from './definitions';
import { collect, resolve } from './props';
import { Scope } from './scope';

import { htmlTags } from './tags';
const html = new Set(htmlTags.split(' '));
const attrs = new Set([
  'class',
  'className',
  'style',
  'title',
  'role',
  'aria-label',
  'disabled',
]);
const scalar = (v: unknown) =>
  ['number', 'string', 'boolean'].includes(typeof v);
type Options = {
  components?: readonly Definition[];
  onError?: (e: Error) => void;
};
type Props = Options &
  (
    | {
        scope: Scope;
        blockId: string;
        content?: never;
        streaming?: never;
        actions?: never;
        userId?: never;
        actionTimeoutMs?: never;
        maxWorkers?: never;
      }
    | {
        content: string;
        streaming?: boolean;
        actions?: readonly Action[];
        userId?: string;
        actionTimeoutMs?: number;
        maxWorkers?: number;
        scope?: never;
        blockId?: never;
      }
  );

class Boundary extends Component<
  { name: string; onError?: (e: Error) => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? (
      <span role="alert">{this.props.name} failed to render</span>
    ) : (
      this.props.children
    );
  }
}

function View({
  scope,
  blockId,
  components,
  onError,
}: Options & { scope: Scope; blockId: string }) {
  components ??= scope.components;
  const block = scope.get(blockId);
  useSyncExternalStore(block.subscribe, block.snapshot, block.snapshot);
  const registry = useMemo(
    () => new Map(components?.map((d) => [d.name, d])),
    [components],
  );
  const cache = useMemo(
    () => new WeakMap<Node, { version: number; output: ReactNode }>(),
    [registry, block, scope.error, onError],
  );
  function draw(node: Node): ReactNode {
    if (node.text !== undefined) return node.text;
    const version = state(node).version;
    const cached = cache.get(node);
    if (cached?.version === version) return cached.output;
    const output = renderNode(node);
    cache.set(node, { version, output });
    return output;
  }
  function renderNode(node: Node): ReactNode {
    if (node.text !== undefined) return node.text;
    const def = registry.get(node.tag);
    if (node.tag && !def && !html.has(node.tag)) return null;
    let issues: string[] = [];
    const data: Record<string, unknown> = Object.create(null);
    const events: Record<string, unknown> = Object.create(null);
    let fields = node.attrs,
      content = node.children;
    if (def) {
      try {
        const props = collect(node, def, block.values);
        issues = props.issues;
        fields = props.fields;
        content = props.children;
      } catch (e) {
        return (
          <span key={node.id} role="alert">
            {(e as Error).message}
          </span>
        );
      }
    }
    for (const [key, attr] of fields) {
      const plan = 'plan' in attr ? attr.plan : undefined;
      if (plan?.kind === 'event') {
        const schemas = def
          ? def.events.get(key)
          : node.tag === 'button' && key === 'onClick'
            ? []
            : undefined;
        if (!schemas) continue;
        const ready = !scope.error && block.values.get(plan.id) === true;
        if (!ready) {
          if (!def) events.disabled = true;
          continue;
        }
        events[key] = (...args: unknown[]) => {
          if (!schemas.length) {
            scope.dispatch(plan.id, []);
            return;
          }
          const checked = schemas.map((schema, i) => schema.safeParse(args[i]));
          if (
            schemas.length !== args.length ||
            checked.some((x) => !x.success)
          ) {
            onError?.(Error('Invalid event ' + node.tag + '.' + key));
            return;
          }
          scope.dispatch(
            plan.id,
            checked.map((x) => x.data),
          );
        };
        continue;
      }
      const v = resolve(attr, block.values);
      if (v === undefined) continue;
      if (!node.tag) return scalar(v) ? String(v) : null;
      if (def) data[key] = v;
      else if (attrs.has(key)) {
        if (key === 'style') {
          if (
            v &&
            typeof v === 'object' &&
            !Array.isArray(v) &&
            Object.entries(v).every(
              ([key, value]) =>
                ![
                  '__proto__',
                  'constructor',
                  'prototype',
                  'hasOwnProperty',
                ].includes(key) && scalar(value),
            )
          )
            data.style = v;
        } else if (scalar(v)) data[key === 'class' ? 'className' : key] = v;
      }
    }
    if (!node.tag) return null;
    const children = content.map(draw);
    if (def) {
      try {
        const result = def.data.safeParse(data);
        if (!result.success) {
          const pending = [...fields.values()].some(
            (a) =>
              'plan' in a &&
              a.plan.kind === 'value' &&
              !block.values.has(a.plan.id),
          );
          if (!node.closed || pending) return null;
          return (
            <span key={node.id} role="alert">
              Invalid props for {def.name}
            </span>
          );
        }
        return (
          <Boundary key={node.id} name={def.name} onError={onError}>
            {def.render({
              ...result.data,
              ...events,
              key: node.id,
              ...(children.length ? { children } : {}),
            })}
            {issues.length > 0 && <span role="alert">{issues[0]}</span>}
          </Boundary>
        );
      } catch {
        return (
          <span key={node.id} role="alert">
            Invalid props for {def.name}
          </span>
        );
      }
    }
    if ((node.tag === 'br' || node.tag === 'hr') && children.length)
      return null;
    if (node.tag === 'button') data.type = 'button';
    return createElement(
      node.tag,
      { ...data, ...events, key: node.id },
      children.length ? children : undefined,
    );
  }
  return (
    <>
      {block.compiler.roots.map(draw)}
      {scope.error && <span role="alert">{scope.error.message}</span>}
    </>
  );
}

function Standalone({
  content,
  streaming = false,
  actions,
  userId,
  actionTimeoutMs,
  maxWorkers,
  components,
  onError,
}: Options & {
  content: string;
  streaming?: boolean;
  actions?: readonly Action[];
  userId?: string;
  actionTimeoutMs?: number;
  maxWorkers?: number;
}) {
  const [scope, setScope] = useState<Scope>();
  useEffect(() => {
    const current = new Scope({
      actions,
      userId,
      actionTimeoutMs,
      maxWorkers,
      onError,
    });
    setScope(current);
    return () => current.dispose();
  }, []);
  useEffect(() => {
    scope?.update({ blockId: 'main', content, streaming });
  }, [scope, content, streaming]);
  return scope ? (
    <View
      scope={scope}
      blockId="main"
      components={components}
      onError={onError}
    />
  ) : null;
}
export function StreamRenderer(props: Props) {
  return props.scope ? <View {...props} /> : <Standalone {...props} />;
}
