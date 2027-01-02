import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

/*
 * The look of the shell for CodeMirror (docs/05-theme.md, section 7). CodeMirror puts these
 * rules into the page as they are, so they can use the CSS variables directly.
 */

const SURFACES = EditorView.theme(
  {
    '&': { height: '100%', backgroundColor: 'var(--color-void)', color: 'var(--color-text)' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
      fontSize: 'var(--text-small)',
      lineHeight: 'var(--text-small--line-height)',
      fontVariantLigatures: 'none',
    },
    '.cm-content': { caretColor: 'var(--color-accent)' },
    '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--color-accent)' },
    '.cm-gutters': {
      backgroundColor: 'var(--color-void)',
      color: 'var(--color-faint)',
      borderRight: '1px solid var(--color-line)',
    },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--color-base)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'var(--color-line)',
    },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': {
      backgroundColor: 'var(--color-line)',
    },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
      backgroundColor: 'var(--color-hover)',
      outline: '1px solid var(--color-line-strong)',
    },
  },
  { dark: true },
);

const CODE_COLORS = HighlightStyle.define([
  { tag: [tags.keyword, tags.definitionKeyword], color: 'var(--color-image)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--color-network)' },
  { tag: [tags.number, tags.bool, tags.atom], color: 'var(--color-volume)' },
  {
    tag: [tags.propertyName, tags.definition(tags.propertyName), tags.variableName],
    color: 'var(--color-container)',
  },
  { tag: tags.comment, color: 'var(--color-faint)' },
  { tag: [tags.punctuation, tags.operator], color: 'var(--color-muted)' },
  { tag: tags.invalid, color: 'var(--color-error)' },
]);

export const EDITOR_THEME: Extension = [SURFACES, syntaxHighlighting(CODE_COLORS)];
