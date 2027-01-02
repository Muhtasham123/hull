# 12. Deployment and operations

How the site gets online for free and stays healthy.

**When.** The site goes online only after all phases of [13-build-plan.md](13-build-plan.md) are finished. Until then nothing in sections 2 and 5 that needs Cloudflare is done. The automatic checks in section 4 run from the start.

## 1. Where it runs

**Cloudflare Pages, free plan.** The build produces a folder of files, `dist/`, and Cloudflare serves it. There is no server of ours, no database and no secret key in the site.

The free plan [limits](https://developers.cloudflare.com/pages/platform/limits/) builds per month, files per site and the size of a single file. A site of about 100 pages is far below them, but check the page for current numbers before launch.

Cloudflare also offers static hosting through [Workers static assets](https://developers.cloudflare.com/workers/static-assets/), where its newer features appear, and requests for static files are free there too. Pages is simpler to start with. Moving later changes a small config file, not the site.

**No lock-in.** `dist/` works on any static host, such as GitHub Pages or Netlify. Only `_headers` is specific.

## 2. Set up once, after the last phase

1. Put the project in a GitHub repository, as described in [15-git-workflow.md](15-git-workflow.md).
2. In the Cloudflare dashboard, create a Pages project and connect the repository.
3. Settings:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Output folder | `dist` |
| Production branch | `main` |
| Environment variable | `NODE_VERSION` = `24` |

4. Put the real address in `site` in `astro.config.mjs`.

From then on, a push to `main` updates the site, and every other branch gets its own preview address.

## 3. Headers

```text title="public/_headers"
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

Files in `/_astro/` have a fingerprint in their name, so browsers can keep them for a year. A teacher who wants to embed the site in a course page will need `X-Frame-Options` removed; that is a later decision.

A Content Security Policy is planned for phase 10, because Astro's inline start-up scripts and the highlighter's inline styles have to be allowed carefully.

## 4. Automatic checks

```yaml title=".github/workflows/verify.yml"
name: Verify

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run verify

  # The browser tests, in parts that run side by side. scripts/browser-test-parts.test.ts
  # checks that every test file is in exactly one part.
  browser:
    name: browser (${{ matrix.part }})
    runs-on: ubuntu-latest
    timeout-minutes: 20
    strategy:
      fail-fast: false
      matrix:
        include:
          - part: pages
            files: 'e2e.(?!module-)'
          - part: module-1
            files: 'e2e.module-1\.'
          - part: module-2
            files: 'e2e.module-2\.'
          - part: module-3
            files: 'e2e.module-3\.'
          - part: module-3b
            files: 'e2e.module-3b\.'
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e -- --project=chromium --reporter=list,html "${{ matrix.files }}"
      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: playwright-report-${{ matrix.part }}
          path: playwright-report

  # One name for all parts together, so "main" can require it however many parts there are.
  browser-tests:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    needs: browser
    if: always()
    steps:
      - run: test "${{ needs.browser.result }}" = "success"
```

The browser tests take far longer than all other checks together, so they run in parts side by side. A part is a pattern for the names of its test files. A new module gets a part of its own here, and `scripts/browser-test-parts.test.ts` fails when a test file is in no part or in two.

Then require `verify` and `browser-tests` before merging to `main`: [15-git-workflow.md](15-git-workflow.md), section 4. `browser-tests` passes only when every part has passed.

## 5. Release steps

1. `npm run verify` passes on `main`.
2. Run the checks by hand in [11-testing.md](11-testing.md).
3. Raise the version in `package.json` and add a line to `CHANGELOG.md`.
4. Tag it and push the tag: [15-git-workflow.md](15-git-workflow.md), section 10.
5. From version 1.0 on: open the live site and run one lesson from start to finish. Earlier versions are tags only, so open the site on your own computer instead.

**If something is broken on the live site**, open the project in the Cloudflare dashboard and roll back to the previous deployment. Fix it calmly afterwards.

Only version 1.0 and later ones are online:

| Version | Contains |
|---|---|
| 0.1 | Modules 1 to 3 with shell, machine view and labs (end of phase 4) |
| 0.2 | Module 4: building images |
| 0.3 | Modules 5 and 6: storage and networking |
| 0.4 | Modules 7 and 8: registries and Compose |
| 0.5 | Module 9: advanced |
| 1.0 | Search, export and import, full review |

## 6. Costs

| Item | Cost |
|---|---|
| Hosting, preview addresses, HTTPS | Free |
| GitHub repository and automatic checks | Free for public repositories; private ones have a monthly allowance |
| Packages and fonts | Free and open source |
| Address such as `hull.pages.dev`, if available | Free |
| Your own domain | Optional, paid yearly |

## 7. Legal page

`/about` contains:

- What is simulated, and what differs from real Docker.
- That nothing is collected and progress stays in the browser.
- The trademark notice asked for by Docker's [guidelines](https://www.docker.com/legal/trademark-guidelines/): "Docker and the Docker logo are trademarks or registered trademarks of Docker, Inc. in the United States and/or other countries. Docker, Inc. and other parties may also have trademark rights in other terms used herein."
- A sentence that the project is independent and not affiliated with or endorsed by Docker, Inc.

Do not use the Docker whale logo.

## 8. Upkeep

| How often | Task |
|---|---|
| Monthly | `npm outdated`, then update small versions and run everything |
| Every three months | Read Docker's [release notes](https://docs.docker.com/engine/release-notes/) for changed output. Update captures and tests. |
| Yearly | Large version updates, one at a time, each in its own branch |
