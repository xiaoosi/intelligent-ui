import {
  createElement,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { Node } from './compiler';
import type { Definition } from './definitions';
import { collect, resolve } from './props';
import { Scope } from './scope';

const html = new Set(
  'div section article header footer h1 h2 h3 h4 p span strong em small b i ul ol li br hr label button'.split(
    ' ',
  ),
);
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
    | { scope: Scope; blockId: string; content?: never; streaming?: never }
    | { content: string; streaming?: boolean; scope?: never; blockId?: never }
  );

function View({
  scope,
  blockId,
  components,
  onError,
}: Options & { scope: Scope; blockId: string }) {
  const block = scope.get(blockId);
  useSyncExternalStore(block.subscribe, block.snapshot, block.snapshot);
  const registry = useMemo(
    () => new Map(components?.map((d) => [d.name, d])),
    [components],
  );
  function draw(node: Node): ReactNode {
    if (node.text !== undefined) return node.text;
    const def = registry.get(node.tag);
    if (node.tag && !def && !html.has(node.tag)) return null;
    const data: Record<string, unknown> = Object.create(null);
    const events: Record<string, unknown> = Object.create(null);
    let fields = node.attrs,
      content = node.children;
    if (def) {
      try {
        const props = collect(node, def, block.values);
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
          events.disabled = true;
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
            Object.values(v).every(scalar)
          )
            data.style = v;
        } else if (scalar(v)) data[key === 'class' ? 'className' : key] = v;
      }
    }
    if (!node.tag) return null;
    const children = content.map(draw);
    if (def) {
      const result = def.data.safeParse(data);
      if (!result.success) return null;
      return def.render({
        ...result.data,
        ...events,
        key: node.id,
        ...(children.length ? { children } : {}),
      });
    }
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
  components,
  onError,
}: Options & { content: string; streaming?: boolean }) {
  const [scope, setScope] = useState<Scope>();
  useEffect(() => {
    const current = new Scope(onError);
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
