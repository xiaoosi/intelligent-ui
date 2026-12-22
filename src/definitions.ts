import { z } from 'zod';
import { createElement, type ComponentType, type ReactNode } from 'react';

type Schema = z.ZodType;
type EventSpec = { kind: 'event'; args: Schema[] };
type Fields = Record<string, Schema | EventSpec>;
type Args<T extends Schema[]> = { [I in keyof T]: z.output<T[I]> };
type Props<F extends Fields> = {
  [K in keyof F]: F[K] extends EventSpec
    ? ((...args: Args<F[K]['args']>) => void) | undefined
    : F[K] extends Schema
      ? z.output<F[K]>
      : never;
};
export function event<T extends Schema[]>(...args: T) {
  return { kind: 'event' as const, args };
}
export interface Definition {
  name: string;
  description?: string;
  data: z.ZodObject;
  events: ReadonlyMap<string, Schema[]>;
  render(props: Record<string, unknown>): ReactNode;
}
export function defineComponent<F extends Fields>(options: {
  name: string;
  description?: string;
  props: F;
  component: ComponentType<Props<F>>;
}): Definition {
  const { name, description, component } = options;
  if (!/^[A-Z]\w*$/.test(name)) throw Error('Use a capitalized component name');
  const fields: Record<string, Schema> = Object.create(null);
  const events = new Map<string, Schema[]>();
  for (const [key, field] of Object.entries(options.props)) {
    if (field instanceof z.ZodType) fields[key] = field;
    else events.set(key, field.args);
  }
  return {
    name,
    description,
    data: z.strictObject(fields),
    events,
    render: (props) => createElement(component, props as Props<F>),
  };
}
