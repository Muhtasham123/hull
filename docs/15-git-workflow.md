# 15. Git and GitHub

Everything about version control, from an empty folder to a release. Do sections 1 to 4 once, before phase 0. Use sections 5 to 8 every day.

## 1. Set up Git on your computer

Install Git from https://git-scm.com, then check it with `git --version`. Tell Git who you are:

```bash
git config --global user.name "Your Name"
git config --global user.email "your-email@example.com"
git config --global init.defaultBranch main
git config --global pull.ff only
```

**Your email becomes part of every commit, and anyone can see it in a public repository.** To keep it private, use the `noreply` address shown at https://github.com/settings/emails.

`pull.ff only` makes `git pull` stop instead of creating a surprise merge.

## 2. Create the repository

Unzip the documents into an empty folder, so that `CLAUDE.md`, `README.md` and `docs/` are at the top level. Before the first commit, add two files.

**`.gitignore`:** copy it from [02-requirements.md, section 5](02-requirements.md#5-configuration-files). It keeps `node_modules`, build output and `.env` out of Git.

**`.gitattributes`:** this keeps line endings the same on Windows, Mac and Linux. Without it, the formatting check can fail on Windows for files nobody changed.

```text title=".gitattributes"
* text=auto eol=lf
*.png binary
*.jpg binary
*.webp binary
*.woff2 binary
```

Then, inside the folder:

```bash
git init -b main
git add .
git status
git commit -m "docs: add project documentation"
```

Read the `git status` list before committing. It should show only the documents and these two files.

## 3. Put it on GitHub

1. Open https://github.com/new. Name it `hull`, and choose public or private.
2. **Leave README, .gitignore and license unticked**, because an empty repository avoids a conflict on the first push.
3. Connect and push, with your own user name in the address:

```bash
git remote add origin https://github.com/YOUR-USERNAME/hull.git
git push -u origin main
```

Git for Windows and VS Code open a browser window to sign in the first time. If you use the GitHub CLI, `gh repo create hull --private --source=. --push` replaces all three steps.

| | Public | Private |
|---|---|---|
| Who can read it | Everyone | You and people you invite |
| Automatic checks | Free | Free up to a monthly allowance |
| Enforced rules on `main` | Included in the free plan | Need a paid plan |
| Before launch | Choose a license, because without one nobody may reuse the code | |

## 4. Protect `main`

`main` is always in a working state, because every phase starts from it. Once the site is online, every change to it also goes live. Set this up **after phase 0**, when the automatic check in [12-deployment.md](12-deployment.md#4-automatic-checks) has run at least once.

In the repository, open Settings, then Rules, then Rulesets, and create a branch ruleset for the default branch:

- Require a pull request before merging. Required approvals: 0 while you work alone.
- Require status checks to pass, and choose `verify` and `browser-tests`. The second one stands for all parts of the browser tests.
- Block force pushes, and restrict deletions.

In Settings, General, allow only squash merging and turn on "Automatically delete head branches". On a free private repository the ruleset is not enforced, so follow the same rules by habit.

## 5. The daily cycle

One branch per task, one pull request per branch.

```mermaid
flowchart LR
  main(["main"]) --> branch["New branch"]
  branch --> work["Work and commit<br/>in small steps"]
  work --> verify["npm run verify"]
  verify -->|"fails"| work
  verify -->|"passes"| push["Push and open<br/>a pull request"]
  push --> checks{"Checks pass and<br/>review is fine?"}
  checks -->|"no"| work
  checks -->|"yes"| merge["Squash and merge"]
  merge --> main
```

```bash
# 1. Start from the newest main
git switch main
git pull
git switch -c phase-1/shell-parser

# 2. Work, then commit each finished piece
git status
git diff
git add src/engine/shell
git commit -m "feat(engine): parse quotes and variables"

# 3. Check and publish
npm run verify
git push -u origin phase-1/shell-parser
```

4. Open the pull request with the link that Git prints. Read the whole diff yourself, especially what Claude Code wrote.
5. When the check is green, choose **Squash and merge**. The title becomes the commit on `main`, so write it in the format from section 6.
6. Clean up:

```bash
git switch main
git pull
git branch -D phase-1/shell-parser
```

`-D` deletes without checking. It is used because a squash merge creates a new commit, so Git often cannot tell that the branch was merged. Look on GitHub first to be sure it was.

**Before phase 0 is merged** there is no `npm run verify` on `main`. Phase 0 itself uses the branch `phase-0/setup` and adds it.

## 6. Names and messages

**Branches:** `phase-<number>/<task>` for planned work, such as `phase-3/overview-scene`. Otherwise `fix/<problem>`, `docs/<topic>` or `lesson/<name>`.

**Commits:** `type(area): what changed`. The area may be left out.

| Type | For | Example |
|---|---|---|
| `feat` | New behaviour | `feat(engine): add docker network connect` |
| `fix` | A bug | `fix(terminal): keep history after Ctrl+C` |
| `content` | Lessons, labs, glossary | `content(containers): add the ports lesson` |
| `docs` | These documents | `docs: record the hosting decision` |
| `test` | Tests only | `test(engine): cover port conflicts` |
| `refactor` | Same behaviour, better code | `refactor(engine): split the option parser` |
| `style` | Look of the site | `style: align the tab line` |
| `chore` | Packages and tools | `chore: update Astro to 7.5.4` |

- Start with a verb, as if giving an order: "add", not "added". Keep the first line under 72 characters.
- When the reason is not obvious, leave a blank line and explain why.
- One commit does one thing. If the message needs "and", consider two commits.

## 7. What never goes into Git

- Passwords, tokens and `.env` files. This project needs none.
- `node_modules`, `dist` and test reports. They can be made again.

`package-lock.json` **does** go in. It guarantees that everyone installs the same versions.

**If a secret is ever pushed,** cancel it at the service that issued it straight away. Deleting the file is not enough, because it stays in the history.

## 8. Undoing things

| Situation | Command | Loses work? |
|---|---|---|
| Unstage a file | `git restore --staged <file>` | No |
| Throw away changes in a file | `git restore <file>` | **Yes**, those changes |
| Fix the last commit message, not pushed yet | `git commit --amend` | No |
| Undo the last commit but keep the changes, not pushed yet | `git reset --soft HEAD~1` | No |
| Put work aside for a moment | `git stash -u`, later `git stash pop` | No |
| Undo something already on `main` | On a new branch: `git revert <commit>`, then a pull request | No |
| Find a commit that seems lost | `git reflog` | No |

If a branch falls behind and conflicts, run `git fetch` and `git merge origin/main` on the branch. Fix the marked places, run `npm run verify`, then commit.

Never force push to `main`, and never use `git reset --hard` without reading `git status` first.

## 9. Working with Claude Code

- Create the branch first, or ask Claude Code to. Commit your own changes before it starts, so that you can always go back.
- Let it commit after each finished piece. Review with `git diff main...HEAD`.
- It must not push, merge, force push, rewrite history or delete branches unless you ask for that in the session.
- One session, one branch.

## 10. Releases

Releases are tags on `main`. The full list of steps is in [12-deployment.md](12-deployment.md#5-release-steps). The Git part is:

```bash
git switch main
git pull
git tag -a v0.1.0 -m "Modules 1 to 3"
git push origin v0.1.0
```

Raise the version and update `CHANGELOG.md` through a normal pull request before tagging. Never move or reuse a tag that has been pushed.
