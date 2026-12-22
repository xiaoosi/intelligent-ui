import { z } from 'zod';
import type { Attribute, Node } from './compiler';
import type { Definition } from './definitions';

type Values = ReadonlyMap<string, unknown>;
export function resolve(attr: Attribute, values: Values) {
  if ('literal' in attr) return attr.literal;
  return values.has(attr.plan.id) ? values.get(attr.plan.id) : attr.fallback;
}
function unwrap(schema: z.ZodType): z.ZodType {
  while (
    schema instanceof z.ZodDefault ||
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodNullable
  )
    schema = schema.unwrap() as z.ZodType;
  return schema;
}
function meaningful(n: Node) {
  return n.text === undefined || n.text.trim().length > 0;
}
function expression(n: Node) {
  const parts = n.children.filter(meaningful);
  const first = parts[0];
  return parts.length === 1 && first && !first.tag
    ? first.attrs.get('text')
    : undefined;
}

function read(
  node: Node,
  schema: z.ZodType,
  values: Values,
  issues: string[],
): unknown {
  const type = unwrap(schema);
  const parts = node.children.filter(meaningful);
  const expr = expression(node);
  if (expr && !node.attrs.size) return resolve(expr, values);
  if (type instanceof z.ZodArray) {
    const items: unknown[] = [];
    const element = type.element as z.ZodType;
    for (const child of parts) {
      // Preserve the last contiguous valid prefix. Skipping an index would
      // associate later data with the wrong label.
      try {
        if (child.tag !== 'item') throw Error('Expected <item>');
        const raw = read(child, element, values, issues);
        if (raw === undefined) break;
        if (!element.safeParse(raw).success) {
          if (!child.closed) break;
          throw Error('Invalid item');
        }
        items.push(raw);
      } catch (e) {
        issues.push(
          node.tag + '[' + items.length + ']: ' + (e as Error).message,
        );
        break;
      }
    }
    return items;
  }
  if (type instanceof z.ZodObject) {
    const data: Record<string, unknown> = Object.create(null);
    const seen = new Set<string>();
    const field = (key: string) => {
      if (seen.has(key)) throw Error('Duplicate field ' + key);
      if (!Object.hasOwn(type.shape, key)) throw Error('Unknown field ' + key);
      seen.add(key);
      return type.shape[key] as z.ZodType;
    };
    for (const [key, attr] of node.attrs) {
      field(key);
      const value = resolve(attr, values);
      if (value === undefined) return undefined;
      data[key] = value;
    }
    for (const child of parts) {
      const value = read(child, field(child.tag), values, issues);
      if (value !== undefined) data[child.tag] = value;
      else if (child.closed) return undefined;
    }
    return data;
  }
  if (node.attrs.size || parts.some((p) => p.tag))
    throw Error('Expected a scalar in ' + node.tag);
  if (!node.closed && !(type instanceof z.ZodString)) return undefined;
  const text = [];
  for (const child of node.children) {
    const value = child.text ?? resolve(child.attrs.get('text')!, values);
    if (value === undefined) return undefined;
    text.push(value);
  }
  const raw = text.join('').trim();
  if (type instanceof z.ZodNumber && raw !== '') return Number(raw);
  if (type instanceof z.ZodBoolean && ['true', 'false'].includes(raw))
    return raw === 'true';
  return raw;
}

// Consume only registered fields. Other nodes remain ordinary React children.
export function collect(node: Node, def: Definition, values: Values) {
  const issues: string[] = [];
  const fields = new Map(node.attrs);
  const children: Node[] = [];
  for (const child of node.children) {
    const key = child.tag;
    const event = def.events.has(key);
    if (!event && !Object.hasOwn(def.data.shape, key)) {
      if (meaningful(child)) children.push(child);
      continue;
    }
    if (fields.has(key)) throw Error('Duplicate prop ' + node.tag + '.' + key);
    if (event) {
      const attr = expression(child);
      if (!attr || !('plan' in attr) || attr.plan.kind !== 'event') {
        if (child.closed) throw Error('Expected callback in ' + key);
        continue;
      }
      fields.set(key, attr);
    } else {
      fields.set(key, {
        literal: read(child, def.data.shape[key] as z.ZodType, values, issues),
      });
    }
  }
  return { fields, children, issues };
}
