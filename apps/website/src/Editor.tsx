import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
export default function Editor({
  value,
  onChange,
  dark,
}: {
  value: string;
  onChange?: (text: string) => void;
  dark: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const saved = useRef(value);
  saved.current = value;
  useEffect(() => {
    const view = new EditorView({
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
        ...(dark ? [oneDark] : []),
      ],
    });
    return () => view.destroy();
  }, [dark, onChange]);
  return <div className="editor" ref={host} />;
}
