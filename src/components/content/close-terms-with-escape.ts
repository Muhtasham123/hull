/**
 * Lets Escape take the definition of a term away without moving the pointer or the focus,
 * because it covers the text below it. It can open again once the word was left.
 */
export function closeTermsWithEscape(root: Document): void {
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      for (const term of root.querySelectorAll('.term:is(:hover, :focus-within)')) {
        term.setAttribute('data-closed', '');
      }
    }
  });
  for (const term of root.querySelectorAll('.term')) {
    for (const leaving of ['pointerleave', 'focusout']) {
      term.addEventListener(leaving, () => {
        term.removeAttribute('data-closed');
      });
    }
  }
}
