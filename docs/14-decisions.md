# 14. Decision log

Why things are the way they are. Add an entry when you make a choice that would be hard to change or that a newcomer would question. Do not rewrite old entries; add a new one that replaces them.

| # | Decision | Status |
|---|---|---|
| 1 | Simulate Docker in the browser | Accepted |
| 2 | No backend, database or accounts | Accepted |
| 3 | Astro for pages, React for the workspace | Accepted |
| 4 | Plan first, then play | Accepted |
| 5 | SVG with Motion for the machine view | Accepted |
| 6 | Copy recorded output from Docker 29 | Accepted |
| 7 | TypeScript 6.0, not 7 | Accepted, review when tools support 7 |
| 8 | A name without "Docker" in it | Accepted, final name open |
| 9 | Dark theme only | Accepted |
| 10 | Cloudflare Pages | Accepted |
| 11 | Values that change on every run come from the machine or a recorded example | Accepted |

## 1. Simulate Docker in the browser

**Why.** Real containers need a server for each student. That costs money and has to be protected from abuse. A simulator is free, safe and instant, and it knows exactly what to animate.
**Cost.** We only support what we write, and output can fall behind real Docker. We answer with a fixed command list, honest "not supported" messages, and a "Try it on your own computer" section in each lesson.

## 2. No backend, database or accounts

**Why.** Students start at once, there is no private data to protect, and hosting is free.
**Cost.** Progress stays on one device and is lost when browser data is cleared. Export and import in phase 10 reduces this.

## 3. Astro for pages, React for the workspace

**Why.** Most of the site is text, which should load fast and work without JavaScript. The workspace is a real application and needs React.
**Instead of.** React with Vite alone: one tool fewer, but lessons would depend on JavaScript. Next.js: more than a static site needs.

## 4. Plan first, then play

**Why.** One plan feeds the shell and the animation, so they always agree. It also gives speed control, step mode, looking back and simple tests.
**Cost.** A command cannot react to something that happens while it plays. Long-running commands use an attachment instead.

## 5. SVG with Motion for the machine view

**Why.** Scenes have dozens of objects, not thousands. SVG is sharp at any size, easy to style with our tokens, can be read by screen readers and can be tested.
**Instead of.** Canvas or WebGL: faster with thousands of objects, but harder on every other point.

## 6. Copy recorded output from Docker 29

**Why.** Students compare the site with their own terminal. Output recorded from Docker Engine 29.10.2 and Compose 5.8.1 leaves no guessing.
**Cost.** It has to be recorded again when Docker changes. Lesson 2.3 explains the older `docker images` layout, because most tutorials still show it.

## 7. TypeScript 6.0, not 7

**Why.** `typescript-eslint` 8.77 and `@astrojs/check` 0.9 do not support TypeScript 7 yet.
**Review.** When both list 7 in their supported versions.

## 8. A name without "Docker" in it

**Why.** Docker's trademark guidelines do not allow the word in the title of a website, product or domain name. The working name is HULL and sits in one config file.

## 9. Dark theme only

**Why.** It is the look we want, and one theme means half the design and checking. Contrast is well above the required level.
**Cost.** Some people read better on light backgrounds. All colors are tokens, so a light theme can be added later.

## 10. Cloudflare Pages

**Why.** Free, fast, with a preview for each branch.
**Instead of.** Cloudflare Workers static assets: equally free, with more features we do not need yet. The output works on either.

## 11. Values that change on every run come from the machine or a recorded example

**Why.** Some real output is different each time: process IDs, times, interface numbers, download speeds. Decision 6 says to copy recordings, but no single recording is "the" right value, so commands such as `ps`, `ip` and `apt-get` could not be simulated at all.
**Rule.** Keep the recorded wording, columns and order exactly. Take the changing value from the simulated machine, its simulated time, or a fixed recorded example. The same machine and command always give the same output. Everything else must still match a real recording.
**Instead of.** Random values: they look more real, but break tests, saved labs and looking back.
**Cost.** A student who compares closely sees other numbers on their own computer. That is also true between two real computers.

## 12. GitHub Codespaces for development

**Why.** On a computer with two cores and 7 GB of memory, installing the packages took about 30 minutes. GitHub's own computers need about 10 seconds. A codespace with 4 cores also has the same Docker version as most recordings, 29.10.2.
**Instead of.** Working only on one's own computer, which still works and needs nothing from `.devcontainer`.
**Cost.** The free hours per month are limited, and larger machines use them faster. Stop a codespace when the work is done.

## 13. 480 KB of JavaScript for a lesson page

**Why.** The lessons about building images need the build engine, the Build scene and the recorded builds together. The pages were already close to the old limit of 400 KB.
**Instead of.** Leaving out parts of the build, or showing recorded pictures of it.
**Cost.** The first visit takes a little longer on a slow line. New scenes, groups of commands and the file editor still load on demand, so a page pays only for what its lesson uses.
**Review.** When a page comes close to 480 KB. First look for something that can load later.

## Template

```text
## N. Title

**Why.** The problem and the reason for this choice.
**Instead of.** What else was considered.
**Cost.** What we give up, and how we handle it.
**Review.** When to look again.
```
