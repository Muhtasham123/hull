export interface NavigationLink {
  label: string;
  href: string;
}

/** The pages in the menu at the top. The shell's hint names "Commands", so keep that word. */
export const NAVIGATION: readonly NavigationLink[] = [
  { label: 'Curriculum', href: '/curriculum' },
  { label: 'Playground', href: '/playground' },
  { label: 'Commands', href: '/commands' },
  { label: 'Glossary', href: '/glossary' },
  { label: 'About', href: '/about' },
];
