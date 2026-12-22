import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, WidgetType, type DecorationSet } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';

class Cursor extends WidgetType {
  toDOM() {
    const el = document.createElement('span');
    el.className = 'cm-streamCursor';
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  eq() {
    return true;
  }
}
const setStream = StateEffect.define<number | undefined>();
const pending = Decoration.mark({ class: 'cm-pending' });
const cursor = Decoration.widget({ widget: new Cursor(), side: 1 });
function build(state: EditorState, pos: number | undefined): DecorationSet {
  const length = state.doc.length;
  if (pos === undefined || pos >= length) return Decoration.none;
  const at = Math.max(0, pos);
  const script = state.doc.toString().indexOf('<script>');
  const live = state.doc.lineAt(at).from;
  const classes = new Map<number, string[]>([[live, ['cm-liveLine']]]);
  if (script >= 0) {
    const from = state.doc.lineAt(script).from;
    classes.set(from, [
      ...(classes.get(from) ?? []),
      at > script ? 'cm-scriptLine arrived' : 'cm-scriptLine',
    ]);
  }
  return Decoration.set(
    [
      ...[...classes].map(([from, names]) =>
        Decoration.line({ class: names.join(' ') }).range(from),
      ),
      cursor.range(at),
      pending.range(at, length),
    ],
    true,
  );
}
const stream = StateField.define<{ pos?: number; deco: DecorationSet }>({
  create: () => ({ deco: Decoration.none }),
  update(value, tr) {
    let pos = value.pos;
    for (const e of tr.effects) if (e.is(setStream)) pos = e.value;
    if (tr.docChanged) pos = undefined;
    if (pos === value.pos && !tr.docChanged) return value;
    return { pos, deco: build(tr.state, pos) };
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
});

export default function Editor({
  value,
  onChange,
  dark,
  streamed,
}: {
  value: string;
  onChange?: (text: string) => void;
  dark: boolean;
  /** Characters already delivered by the simulated stream. */
  streamed?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const saved = useRef(value);
  saved.current = value;
  const position = useRef(streamed);
  position.current = streamed;
  useEffect(() => {
    const current = new EditorView({
      parent: host.current!,
      doc: saved.current,
      extensions: [
        basicSetup,
        javascript({ jsx: true }),
        EditorView.lineWrapping,
        EditorState.readOnly.of(!onChange),
        EditorView.editable.of(!!onChange),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChange?.(u.state.doc.toString());
        }),
        stream,
        ...(dark ? [oneDark] : []),
      ],
    });
    view.current = current;
    current.dispatch({ effects: setStream.of(position.current) });
    return () => current.destroy();
  }, [dark, onChange]);
  useEffect(() => {
    const current = view.current;
    if (!current || current.state.field(stream).pos === streamed) return;
    current.dispatch({ effects: setStream.of(streamed) });
    if (streamed !== undefined && streamed < current.state.doc.length) {
      const coords = current.coordsAtPos(streamed);
      const box = current.scrollDOM.getBoundingClientRect();
      if (coords && (coords.bottom > box.bottom - 24 || coords.top < box.top))
        current.dispatch({
          effects: EditorView.scrollIntoView(streamed, { y: 'center' }),
        });
    }
  }, [streamed]);
  return <div className="editor" ref={host} />;
}
