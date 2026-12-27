/**
 * The product name lives only here, so it can change at any time.
 * Docker's trademark rules forbid "Docker" in the product name or domain,
 * but allow it in a sentence that says what the site teaches.
 */
export interface SiteInfo {
  name: string;
  tagline: string;
  /** Keep in step with `site` in astro.config.mjs. */
  url: string;
  description: string;
}

export const SITE: SiteInfo = {
  name: 'HULL',
  tagline: 'Learn Docker by watching it work',
  url: 'https://hull.example.com',
  description:
    'A free website with lessons, a simulated Docker shell, and an animated view of what every command does inside the machine. No sign-up, nothing to install.',
};
