# Issue tracker

Use `gh` with `ChristopheCVB/coolify-deploy-action`. Confirm the target with
`gh repo view --json nameWithOwner` before filing an issue.

- Publish a ticket or spec with `gh issue create --title "<title>" --body-file <file>`.
- Fetch a ticket with `gh issue view <number> --json number,title,body,labels,comments`.
- List tickets with `gh issue list --state open --json number,title,body,labels,comments`.
  Use `--label` and `--state` to filter, and `--limit` to raise the result cap.
- Comment with `gh issue comment <number> --body-file <file>`. To close a ticket,
  post the explanation first, then run `gh issue close <number>`.
- Apply or remove labels with `gh issue edit <number> --add-label <label>` or `--remove-label <label>`.
- Link a child with `gh issue create --parent <parent>` or
  `gh issue edit <parent> --add-sub-issue <child>`. If sub-issues are unavailable,
  list the child in the parent and add `Part of #<parent>` to the child body.
- Record blockers with `gh issue create --blocked-by <blocker>` or
  `gh issue edit <child> --add-blocked-by <blocker>`. If dependencies are
  unavailable, add `Blocked by: #<blocker>` to the child body.
- Check open blockers with
  `gh api repos/ChristopheCVB/coolify-deploy-action/issues/<number> --jq .issue_dependencies_summary.blocked_by`.
  For blockers recorded in the issue body, check that each linked issue is closed.

## Pull requests as a triage surface

**PRs as a request surface: no.**

When enabled, use `gh pr view`, `gh pr diff`, `gh pr comment`, `gh pr edit`, and
`gh pr close`. Use `author_association` to exclude owners, members, and collaborators
from external PR discovery. For an ambiguous `#<number>`, try `gh pr view <number>`
before `gh issue view <number>`.

## Wayfinding

- Use a `wayfinder:map` issue for the map and link its child tickets as sub-issues.
  Label each child `wayfinder:<type>` (`research`, `prototype`, `grilling`, or `task`).
- In map order, find the first open, unassigned child with zero open blockers.
  List children with `gh api --paginate repos/ChristopheCVB/coolify-deploy-action/issues/<map>/sub_issues`.
  Use the map's task list when it records the children.
- Claim with `gh issue edit <number> --add-assignee @me`. To resolve the child,
  comment with the answer, close it, and add a summary and link to the map.
