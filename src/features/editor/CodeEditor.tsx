import { yaml } from '@codemirror/lang-yaml';
import { bracketMatching, StreamLanguage } from '@codemirror/language';
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile';
import { EditorState } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  lineNumbers,
} from '@codemirror/view';
import { minimalSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import { EDITOR_THEME } from './editor-theme';

/*
 * The only file that loads CodeMirror, so that a page without an open file does not pay for
 * it. Its name is known to scripts/page-size.ts.
 */

export interface CodeEditorProps {
  path: string;
  /** Read out as the name of the text field. */
  name: string;
  text: string;
  onChange: (path: string, text: string) => void;
}

export default function CodeEditor({ path, name, text, onChange }: CodeEditorProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const textRef = useRef(text);

  useEffect(() => {
    onChangeRef.current = onChange;
    textRef.current = text;
  }, [onChange, text]);

  // One view for each file, made when it is shown.
  useEffect(() => {
    const element = elementRef.current;
    if (element === null) {
      return undefined;
    }
    const view = new EditorView({
      parent: element,
      state: EditorState.create({
        doc: textRef.current,
        extensions: [
          createExtensions(path),
          EditorView.contentAttributes.of({ 'aria-label': name }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(path, update.state.doc.toString());
            }
          }),
        ],
      }),
    });
    viewRef.current = view;
    view.focus();
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [path, name]);

  // The text changes from outside when the file is saved or a command changes it.
  useEffect(() => {
    const view = viewRef.current;
    if (view !== null) {
      showText(view, text);
    }
  }, [path, name, text]);

  return <div ref={elementRef} className="h-full min-h-0 overflow-hidden" />;
}

function createExtensions(path: string): Extension {
  return [
    lineNumbers(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    // A steady cursor, as in the shell.
    drawSelection({ cursorBlinkRate: 0 }),
    bracketMatching(),
    // Tab is not among its keys: it moves on to the next control, as on the rest of the page.
    minimalSetup,
    languageOf(path),
    EDITOR_THEME,
  ];
}

function languageOf(path: string): Extension {
  const name = path.slice(path.lastIndexOf('/') + 1);
  if (/^Dockerfile|\.dockerfile$/i.test(name)) {
    return StreamLanguage.define(dockerFile);
  }
  return /\.ya?ml$/.test(name) ? yaml() : [];
}

function showText(view: EditorView, text: string): void {
  const shown = view.state.doc.toString();
  if (shown === text) {
    return;
  }
  // Only what differs at the end is replaced, so the cursor stays where the student types.
  const from = text.startsWith(shown) ? shown.length : 0;
  view.dispatch({ changes: { from, to: shown.length, insert: text.slice(from) } });
}
