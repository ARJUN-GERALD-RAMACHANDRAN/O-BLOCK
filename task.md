# Agent task: organization-authored commits and PRs

## Goal
 
Use the repository owner's authorized organization identity for future commits
and pull requests when that identity is available. Keep the existing game and
controller code working. Explain any platform-enforced identity limits.

## Work
 
1. Set the intended Git author defaults to
   `ARJUN-GERALD-RAMACHANDRAN <arjun@ramachandran.xyz>` in the appropriate
   Git config scope. Prefer repo-local config for a repo-only change; use
   `git config --global` only when the owner explicitly requests it. Confirm
   the email is verified on the GitHub account that will author the commits.
2. Before committing, inspect `git var GIT_AUTHOR_IDENT`,
   `git var GIT_COMMITTER_IDENT`, and any `GIT_AUTHOR_*` /
   `GIT_COMMITTER_*` environment overrides. Environment values can supersede
   Git config. Confirm attribution from the resolved identities and the
   resulting signed commit.
3. Check which GitHub account `gh auth status` reports. Git config controls
   commit metadata. The account that authenticates a commit signature or opens
   a PR is the account the session is signed in as. Open the PR from the
   requested organization-owned account or authorized organization bot when
   the session is authenticated as that identity and has repository access.
4. For an Actions-based identity check, use
   `.github/workflows/organization-identity-check.yml`. It is manually
   triggered with `workflow_dispatch`, uses the least permissions it needs,
   records a unique report, and opens a reviewable PR with `GITHUB_TOKEN`.
   The workflow sets the requested author name/email. The verified email maps
   to the GitHub account that owns it, and the PR is opened by
   `github-actions[bot]`. Repository settings must allow Actions to create
   pull requests; if this is disabled, report that setting.
5. For a meaningful new change, verify the commit's author, committer, and
   signature with
   `git show -s --format='%an <%ae>%n%cn <%ce>%n%B' HEAD` and
   `git verify-commit HEAD` when signed. Verify the PR's actual `author` field
   after opening it. Keep all existing co-author trailers accurate.
6. If the environment injects a different identity, the signing service
   rejects the organization identity, or the GitHub account lacks access,
   report the exact mismatch and give the owner safe setup steps for an
   organization-authorized account or bot.
7. Run relevant repository tests if code is touched, and prefer
   documentation-only or no code changes for identity setup.

## Completion report

Report configured and resolved Git identities, the authenticated GitHub
account, the actual commit author/committer/signature and PR author, and any
environment or permission blocker. Say whether work was opened under the
organization-owned repository and whether the PR itself was opened by the
organization-authorized account.
