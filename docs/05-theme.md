# 05. Theme and interface

Dark, sharp and built for people who like terminals, while staying easy to read for hours.

## 1. The idea: a machined control panel

Think of a rack unit in a server room. Flat dark plates, hard edges, thin lines, small precise labels, and one bright signal color that means "act here".

| Do | Don't |
|---|---|
| Square corners everywhere | Rounded cards, pills |
| 1 px lines to separate areas | Shadows, glows, blur, gradients |
| One accent color, used rarely | Accent on headings, borders and icons at once |
| Large, calm reading text | Tiny gray text on black |
| Monospace for commands, labels and headings | Monospace for paragraphs |
| Motion that explains something | Motion for decoration, fake typing effects, scan lines |

**The signature detail is the notch:** the top right corner of the main panels and the primary button is cut at 45 degrees. Use it only there. If everything has a notch, nothing does.

## 2. Tokens

This file is the single source for every color, size and font. Components never contain a raw color.

```css title="src/styles/tokens.css"
@theme {
  /* Turn off the default palette, corners and shadows, so off-theme classes do not exist. */
  --color-*: initial;
  --radius-*: initial;
  --shadow-*: initial;
  --font-*: initial;

  /* Surfaces, from the back of the page to the front */
  --color-void: #08090b;
  --color-base: #0d0f12;
  --color-raised: #15181d;
  --color-hover: #1d2127;

  /* Lines */
  --color-line: #2a2f37;
  --color-line-strong: #66707d;

  /* Text */
  --color-text: #eceff2;
  --color-muted: #a9b1bb;
  --color-faint: #858e99;

  /* The signal color, and text placed on top of it */
  --color-accent: #d7ff3e;
  --color-on-accent: #0d0f12;

  /* Docker objects: each kind always has the same color, shape and icon */
  --color-image: #b79cff;
  --color-container: #4cc9f0;
  --color-volume: #ffb547;
  --color-network: #5be49b;
  --color-registry: #ff85c0;

  /* Feedback */
  --color-error: #ff6b63;
  --color-warning: #ffb547;
  --color-success: #5be49b;
  --color-info: #8fb8ff;

  /* Fonts */
  --font-mono: 'JetBrains Mono Variable', ui-monospace, 'Cascadia Code', Menlo, monospace;
  --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;

  /* Text sizes, each with its line height */
  --text-label: 0.8125rem;
  --text-label--line-height: 1.25rem;
  --text-small: 0.9375rem;
  --text-small--line-height: 1.5rem;
  --text-body: 1.0625rem;
  --text-body--line-height: 1.8rem;
  --text-title: 1.375rem;
  --text-title--line-height: 1.875rem;
  --text-heading: 1.875rem;
  --text-heading--line-height: 2.375rem;
  --text-display: clamp(2.25rem, 5vw, 3.75rem);
  --text-display--line-height: 1.05;

  /* Motion for interface controls. The machine view has its own timings. */
  --ease-snap: cubic-bezier(0.2, 0, 0, 1);
}

:root {
  --notch: 14px;
  --header-height: 56px;
  --reading-width: 68ch;

  /* Code highlighting inside lessons */
  --astro-code-foreground: var(--color-text);
  --astro-code-background: var(--color-void);
  --astro-code-token-constant: var(--color-volume);
  --astro-code-token-string: var(--color-network);
  --astro-code-token-comment: var(--color-faint);
  --astro-code-token-keyword: var(--color-image);
  --astro-code-token-parameter: var(--color-text);
  --astro-code-token-function: var(--color-container);
  --astro-code-token-string-expression: var(--color-network);
  --astro-code-token-punctuation: var(--color-muted);
  --astro-code-token-link: var(--color-info);
}
```

```css title="src/styles/global.css"
@import 'tailwindcss';
@import '@fontsource-variable/inter';
@import '@fontsource-variable/jetbrains-mono';
@import './tokens.css';
@import './prose.css';

/* A window with room to spare. Many laptops have less, and the shell needs the rows. */
@custom-variant tall (@media (min-height: 48rem));

@layer base {
  html {
    color-scheme: dark;
    background: var(--color-base);
    scroll-padding-top: calc(var(--header-height) + 1rem);
  }

  body {
    color: var(--color-text);
    font-family: var(--font-sans);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  ::selection {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }

  /* One clear focus ring for everything that can be focused. */
  :focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }
}

/* The cut corner. Only for main panels and the primary button. */
@utility notched {
  clip-path: polygon(0 0, calc(100% - var(--notch)) 0, 100% var(--notch), 100% 100%, 0 100%);

  /* The cut corner would clip an outside focus ring, so draw it inside. */
  &:focus-visible {
    outline-color: currentcolor;
    outline-offset: -5px;
  }
}

/* A few words under a control, a moment after the pointer or the focus reaches it. */
@utility tooltip-text {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 10;
  padding: 2px 8px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-raised);
  font-family: var(--font-mono);
  font-size: var(--text-label);
  line-height: var(--text-label--line-height);
  width: max-content;
  pointer-events: none;
  visibility: hidden;

  /* On a phone a long one goes on in a second line, inside the panel. */
  @media (width < 40rem) {
    max-width: 9rem;
  }

  .group\/tooltip:is(:hover, :focus-within) > & {
    visibility: visible;
    transition: visibility 0s 300ms;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    /* Not a tiny time: what a transition makes visible cannot take the focus until it ends. */
    transition-duration: 0s !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
```

```css title="src/styles/prose.css"
/* Lesson text. Applied once, on the element that wraps the MDX content. */
.prose {
  max-width: var(--reading-width);
}

.prose > * + * {
  margin-top: 1.25rem;
}

/* The meaning of a term opens over the text and stays within the width of its paragraph. */
.prose > * {
  position: relative;
}

.prose :is(h2, h3) {
  font-family: var(--font-mono);
  font-weight: 700;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.prose h2 {
  margin-top: 3.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-line);
  font-size: var(--text-heading);
  line-height: var(--text-heading--line-height);
}

.prose h3 {
  margin-top: 2.25rem;
  font-size: var(--text-title);
  line-height: var(--text-title--line-height);
}

.prose a {
  color: var(--color-accent);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.prose a:hover {
  text-decoration-thickness: 2px;
}

.prose ul {
  padding-left: 1.25rem;
  list-style: square;
}

.prose ol {
  padding-left: 1.5rem;
  list-style: decimal;
}

.prose li + li {
  margin-top: 0.5rem;
}

.prose li::marker {
  color: var(--color-faint);
}

.prose :not(pre) > code {
  padding: 0.1em 0.35em;
  background: var(--color-raised);
  font-family: var(--font-mono);
  font-size: 0.9em;
  box-decoration-break: clone;
  overflow-wrap: break-word;
  /* Without this, the font draws -- as one dash and -> as an arrow. Nobody can type those. */
  font-variant-ligatures: none;
}

/* InlineCode.astro marks short code. It moves to the next row as a whole, with the comma after it. */
.prose code.is-short {
  white-space: nowrap;
}

/* A column is narrow, so there a command may break between its words. One word stays whole. */
.prose :is(th, td) code.is-short:not(.is-one-word) {
  white-space: normal;
}

.prose pre {
  padding: 1rem 1.25rem;
  overflow-x: auto;
  border: 1px solid var(--color-line);
  font-family: var(--font-mono);
  font-size: var(--text-small);
  font-variant-ligatures: none;
  line-height: var(--text-small--line-height);
}

.prose table {
  display: block;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: var(--text-small);
  line-height: var(--text-small--line-height);
}

.prose :is(th, td) {
  padding: 0.6rem 1rem 0.6rem 0;
  border-bottom: 1px solid var(--color-line);
  text-align: left;
  vertical-align: top;
}

/* A question that opens to show its answer. */
.prose details {
  border-top: 1px solid var(--color-line);
}

.prose details + details {
  margin-top: 0;
}

.prose details:last-of-type {
  border-bottom: 1px solid var(--color-line);
}

.prose summary {
  padding: 0.75rem 0 0.75rem 1.25rem;
  text-indent: -1.25rem;
  cursor: pointer;
}

.prose details > :not(summary) {
  padding: 0 0 1rem 1.25rem;
}
```

## 3. Color rules

**Contrast, measured.** WCAG AA asks for 4.5:1 for text and 3:1 for control outlines.

| Color | On `base` | On `raised` | On `hover` | Use |
|---|---|---|---|---|
| `text` | 16.6 | 15.4 | 14.0 | Reading text |
| `muted` | 8.9 | 8.2 | 7.5 | Secondary text |
| `faint` | 5.8 | 5.4 | 4.9 | Labels, code comments. Never whole sentences. |
| `line-strong` | 3.8 | 3.5 | 3.2 | Outlines of inputs and buttons |
| `line` | 1.4 | 1.3 | 1.2 | Decorative dividers only |
| `accent` | 16.7 | 15.5 | 14.1 | Primary action, focus, current item, prompt sign |
| `image` | 8.4 | 7.8 | 7.1 | |
| `container` | 10.0 | 9.3 | 8.4 | |
| `volume`, `warning` | 10.9 | 10.1 | 9.2 | |
| `network`, `success` | 11.9 | 11.0 | 10.0 | |
| `registry` | 8.6 | 7.9 | 7.2 | |
| `error` | 6.9 | 6.4 | 5.8 | |

**Accent budget.** On any screen, accent marks at most: one primary button, the current navigation item, the prompt sign, and links in text.

**Color is never the only signal.** Every Docker object has its own shape and icon too, and every status is written in words.

| Object | Color | Shape in the machine view | Lucide icon |
|---|---|---|---|
| Image | `image` | Stack of thin plates, one per layer | `Layers` |
| Container | `container` | Box with a notch and a status strip | `Box` |
| Volume | `volume` | Cylinder | `Database` |
| Network | `network` | Horizontal rail that containers plug into | `Network` |
| Published port | `network` | Small box in the wall of the computer | `DoorOpen` |
| Port in a container | none: `line-strong` outline | Small box with its number and "open" or "closed" | none, the word says it |
| Registry | `registry` | Hexagon | `Warehouse` |
| Process | none: `line-strong` outline | Flat bar | `Activity` |
| Memory of a container with a limit | `container` fill, `error` when it is full, `line-strong` outline | Flat bar, filled as far as the memory is used, with the use and the limit in words | none, the words say it |
| Kernel | none: `muted` outline | Wide bar under everything | `Cpu` |

Two pairs share a color: volume with warning, network with success. That is safe because warnings and successes only appear in the shell and in messages, always with a word or icon.

## 4. Type

| Style | Font | Size | Weight | Use |
|---|---|---|---|---|
| Display | Mono | 36 to 60 px | 800 | Home page headline only |
| Heading | Mono | 30 px | 700 | `h2`, and the lesson title (`h1`), which the lesson layout styles |
| Title | Mono | 22 px | 700 | `h3`, panel titles on wide pages |
| Body | Sans | 17 px | 400 | All reading text |
| Small | Sans | 15 px | 400 | Tables, hints, descriptions |
| Label | Mono | 13 px | 500 | Panel titles, tabs, badges, status |

- 13 px is the smallest size anywhere.
- Reading lines are at most 68 characters wide.
- Use normal sentence case. No all-capital labels: they are harder to read.
- In tables and counters, use `tabular-nums` so digits line up.
- The shell uses 15 px by default. Students can choose from 13 to 22 px.

## 5. Space and layout

Spacing follows Tailwind's 4 px steps. Use 8, 12, 16, 24, 32, 48 and 80 px. Panels touch each other and share a 1 px line, like tiled windows; they do not float with gaps.

### Lesson page, 1024 px and wider

```text
+----------------------------------------------------------------------------------+
| HULL      Curriculum   Playground   Commands                    Search  Settings |
+--------------------------------------+-------------------------------------------+
| 03 Containers / 4 of 9               | Machine            Overview Network Layers|
|                                      |                                           |
| Publishing ports                     |   [ registry ]                            |
|                                      |        |                                  |
| A container has its own network.     |   [ daemon ]----[ image stack ]           |
| Nothing outside can reach it         |        |                                  |
| until you open a port.               |   [ container web ]--- 8080:80 --- host   |
|                                      |                                           |
|  $ docker run -d -p 8080:80 nginx    |-------------------------------------------|
|                          [ Insert ]  | Step 4 of 7  Docker opens host port 8080. |
|                                      | << < pause > >>   0.5x 1x 2x   Step mode  |
| ...                                  +-------------------------------------------+
|                                      | Shell | Dockerfile | compose.yaml         |
|                                      | student@hull:~$ docker run -d -p 8080:80  |
|                                      | 5e2c01f16cb08dae5cdb42a2c2bbb1aa49011fd6  |
|                                      | student@hull:~$ _                         |
|                                      +-------------------------------------------+
| <- Logs                 Variables -> | Tasks 1/3  Start nginx on port 8080  Hint |
+--------------------------------------+-------------------------------------------+
```

- The theory scrolls. The workspace stays in place and fills the height under the header.
- Default split: 42% theory, 58% workspace. The dividers can be dragged, and moved with the arrow keys.
- The machine view gets 64% of the height, and 56% in a window lower than 768 px. There the lines around the shell are tighter too, so that at least five rows are left for it.
- Below 1024 px the page becomes one column, and a bar at the bottom switches between Lesson, Machine and Shell.
- The playground uses the full width for the workspace. Its inspector is below the controls, and on a narrow screen over the picture, as in a lesson.

### Home page

One headline, one sentence, one button, and beside them **a real, working machine view and shell**, already typed with `docker run hello-world` and waiting for Enter. The product explains itself. Below: the nine modules as a plain numbered list, then a short note on what is simulated. No testimonials, no icon grid of features, no statistics.

## 6. Components

| Component | Look | States |
|---|---|---|
| **Primary button** | Accent fill, dark mono text, notch, 44 px high | Hover: white fill. Pressed: moves 1 px down. |
| **Secondary button** | Transparent, 1 px `line-strong` outline | Hover: `hover` fill |
| **Icon button** | 40 px square, no outline, always has a tooltip and an accessible name | Hover: `hover` fill. On: accent icon with a 2 px accent line below |
| **Panel** | `base` or `raised`, 1 px `line` that also follows the notch, 40 px title bar in Label style | Focus inside: `line-strong` outline. On a phone the machine view has only its tabs in the title bar, because the switcher at the bottom already names it |
| **Tabs** | Text on a shared line | Current: `text` color with a 2 px accent line below |
| **Command block** | `void` fill, accent `$`, Insert and Copy buttons always visible | Inserted: button reads "Inserted" for 2 s |
| **Callout** | 3 px line on the left in the meaning's color, icon and word: Note, Careful, Mistake | |
| **Task** | Square checkbox drawn by us, text, Hint button | Done: filled square with a tick, text turns `muted`, not crossed out |
| **Badge** | 1 px outline, Label style, a word such as "running" | |
| **Tooltip** | `raised`, `line-strong` outline, after 300 ms, also on focus | |
| **Input** | `void` fill, `line-strong` outline, 44 px high | Error: `error` outline with a message below |

Buttons say what they do: "Reset lab", "Insert command", "Next step". Never "Submit" or "OK".

Only the 40 px and 44 px heights above are allowed for controls, so touch targets are always large enough.

## 7. The shell

| Part | Color |
|---|---|
| Background | `void` |
| Normal output | `text` |
| Prompt | `student@hull` in `muted`, `~` in `container`, `$` in `accent` |
| Prompt inside a container | `root@5e2c01f16cb0` in `container`, so it is obvious where you are |
| Error | `error` |
| Hint | `info` |
| Cursor | Accent block, steady. No blinking. |

A small "Simulated" label sits in the panel's title bar and links to the About page.

A line under the shell always says how to leave it by keyboard: Esc, then Tab. Tab alone completes a command.

Ligatures are off in the shell. A real terminal shows `->` and `--` as the characters that were typed. All parts of the font load with the shell, so a rare character never asks the server for more.

The terminal's 16 ANSI colors map to the tokens: red to `error`, green to `success`, yellow to `warning`, blue to `info`, magenta to `image`, cyan to `container`, white to `text`, bright black to `faint`. xterm.js needs real values, so read them once from the CSS variables with `getComputedStyle` in `features/terminal/terminal-theme.ts`. Do not copy the hex codes.

**The file editor** uses the same colors. CodeMirror is light by default, so give it our own theme with `EditorView.theme({ ... }, { dark: true })` for the surfaces and a `HighlightStyle` for the code colors, both using the CSS variables directly.

The editor stands in front of the shell, in the same panel, and "Back to the shell" leads back. An open file with unsaved text has the same dot as a scene with news, and the line under the text says it in words. Ctrl+S saves. Tab leaves the text, as everywhere else. On a phone the editor has its own name in the bar at the bottom.

## 8. Writing style in the interface

- Talk to the student as "you". Short sentences, common words.
- Explain a term the first time it appears.
- Errors say what happened and what to do next. No apologies, no jokes at the student's expense.
- Empty areas say how to fill them. An empty machine shows: "Nothing here yet. Run a command in the shell, and watch here what it does." It names no command, because the page around it often suggests one.

## 9. Check before calling a screen finished

- [ ] No rounded corners, shadows, gradients or raw color values
- [ ] Accent stays within its budget
- [ ] Reading text is at least 17 px, and nothing is under 13 px
- [ ] Every control can be reached by Tab, shows the focus ring and has a name
- [ ] The screen still makes sense in grayscale
- [ ] It works at 360, 768, 1024 and 1440 px, and at 200% browser zoom
- [ ] It works with reduced motion turned on
