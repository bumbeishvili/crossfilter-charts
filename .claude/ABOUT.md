# About crossfilter-charts

Made on 2026-12-28 with `rc new`, from the template bumbeishvili/sveltekit-template-v2.

| | |
|---|---|
| Repo | https://github.com/bumbeishvili/crossfilter-charts (private) |
| Live site | the `homepage` field in package.json |
| Hosting | Vercel project `crossfilter-charts`, scope `davidb-team` |
| Stack and commands | README.md and package.json |

## Publish

1. Commit and push to the default branch. Vercel builds every push and puts it live by itself. The computer needs no Vercel login for this.
2. Wait until Vercel is done, about a minute. `gh api repos/bumbeishvili/crossfilter-charts/commits/$(git rev-parse HEAD)/status --jq .state` goes from `pending` to `success`. On `failure`, the same command with `--jq '.statuses[] | .description, .target_url'` says why and gives the page with the build log.
3. Load the live site and check that the change is there.

Vercel builds commits of the GitHub user who owns the repo. The commit's author email must therefore be one that belongs to that GitHub account.

## How the user wants work done here

The user's standing instructions for projects made from the phone (first given 28 Dec 2026):

- Finish with one report: the live URL, what changed, and screenshots of the result at desktop and at phone width. On Remote Control, send the screenshots with the SendUserFile tool.
- No Asana board is set for this project, so the Asana workflow in AGENTS.md does not apply: work without tickets.

## Notes that change

Keep features, decisions and open points in README.md, and update it with each task. An edit inside `.claude/` can stop to ask for approval.
