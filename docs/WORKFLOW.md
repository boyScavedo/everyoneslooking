# Workflow

This file is the single home for branches, pull requests and git steps. Commands assume you are in the repo folder. Commands that run the app or the check need task R1-1 first.

## Branches

- `main`: stable. Always playable, always what Vercel shows as production. Only role 1 merges dev into main, at the checkpoints, with a merge commit.
- `dev`: unstable integration. Every feature lands here first. Default branch on GitHub until submission, so new pull requests aim at dev.
- `feature/<role>-<short-name>`: one task each, for example `feature/r1-breathing`. Also `fix/<role>-<short-name>`. Started from dev, squash merged into dev, then deleted.
- Nobody commits directly to main or dev. GitHub cannot enforce this on a free private repo, so it is a team rule until the repo is public.
- Bug in main: fix it through dev like everything else, then promote again.

```mermaid
gitGraph
  commit id: "docs"
  branch dev
  checkout dev
  branch "feature/r1-breathing"
  checkout "feature/r1-breathing"
  commit id: "feat(game): add breathing window"
  checkout dev
  commit id: "squash of breathing window"
  checkout main
  merge dev id: "promote dev to main"
```

## Daily rhythm

- A branch lives at most 60 minutes. Too big? Merge the working half.
- Before a pull request: fetch, rebase on `origin/dev`, run `pnpm check`. After a rebase of your own feature branch, push with `--force-with-lease`, never on dev or main.
- `pnpm check` = typecheck, lint, vitest. Role 1 adds it with the app skeleton (task R1-1), plus a GitHub action that runs it on pull requests.
- Pull request: what changed, how to see it, a screenshot for visual work. Role 1 merges. If role 1 is busy for more than 10 minutes, any teammate may merge a green one that touches only its owner's folders.
- Commits: Conventional Commits, for example `feat(game): add breathing window`. No AI tool is listed as an author: no Co-Authored-By line in commits and no 'Generated with' line in pull requests.
- Only edit your own folders. Need something elsewhere: ask the owner, do not patch it.
- Nobody waits: role 2 works against a fake GameState, role 3 works against saved lines.

## First setup

1. Install git and the GitHub CLI, then log in with `gh auth login`.
2. Clone the repo and open it:

```bash
git clone https://github.com/boyScavedo/everyoneslooking.git everyoneslooking
cd everyoneslooking
```

3. Switch to dev, which is the default branch:

```bash
git fetch origin
git switch dev
```

4. Install dependencies after task R1-1 exists: `pnpm install`.

## Start a task

```bash
git fetch origin
git switch -c feature/r1-breathing origin/dev
```

Use your role number and a short task name. Work in small commits with Conventional Commit messages:

```bash
git add <files you changed>
git commit -m "feat(game): add breathing window"
```

## Open a pull request

1. Run the check and push the branch:

```bash
git fetch origin
git rebase origin/dev
pnpm check
git push -u origin feature/r1-breathing
```

2. Open the pull request into dev. The body follows the template in `.github/pull_request_template.md`:

```bash
gh pr create --base dev --title "feat(game): add breathing window" --body "## What changed
Adds the breathing window to src/game/sim.

## Task id
R1-5

## How to see it
Run pnpm dev, walk to a ghost and stay."
```

3. Role 1 merges it. Role 1 uses a squash merge and deletes the branch:

```bash
gh pr merge <number> --squash --delete-branch
```

## Update after dev moved

Use this when dev has new commits while your branch is open:

```bash
git fetch origin
git rebase origin/dev
pnpm check
git push --force-with-lease
```

`--force-with-lease` is for your own feature branch only. Never use it on dev or main.

## Promote dev to main

Only role 1 does this, at the checkpoints in the schedule. Promotion is a pull request with a merge commit, so main and dev keep a shared history:

```bash
gh pr create --base main --head dev --title "chore: promote dev to main" --body "Checkpoint <time>"
gh pr merge <number> --merge
```

Use `--merge` here. Never add `--delete-branch`, it would delete dev.

## Solve a conflict

```bash
git fetch origin
git rebase origin/dev
```

Git stops and lists the conflicted files in `git status`. For each file, keep the right lines and remove the conflict markers. If the conflict is in `src/shared` or in another role's folder, ask the owner before you edit it. Then:

```bash
git add <file>
git rebase --continue
pnpm check
git push --force-with-lease
```

To stop and return to the state before the rebase, run `git rebase --abort`.
