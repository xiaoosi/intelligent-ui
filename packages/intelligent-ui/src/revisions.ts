import type { Node } from './compiler';

// Keep parent links and invalidation state outside the serializable syntax tree.
interface State {
  parent?: Node;
  index: number;
  version: number;
  dirtyFrom: number;
}
const states = new WeakMap<Node, State>();
export function attach(node: Node, parent: Node | undefined, index: number) {
  states.set(node, { parent, index, version: 0, dirtyFrom: Infinity });
  touch(node);
}
export function state(node: Node) {
  return states.get(node)!;
}
export function touch(node: Node) {
  let current: Node | undefined = node;
  while (current) {
    const meta: State = state(current);
    meta.version++;
    current = meta.parent;
    if (current) {
      const owner = state(current);
      owner.dirtyFrom = Math.min(owner.dirtyFrom, meta.index);
    }
  }
}
