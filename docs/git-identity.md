# Git and GitHub identity for this repository

This repository is owned by the GitHub organization
`ARJUN-GERALD-RAMACHANDRAN`. Organization ownership of the repo is not the
same as the account that authors a commit, signs a commit, or opens a pull
request.

## Intended Git author (local config)

For work on this clone, the intended Git author and committer defaults are:

```
ARJUN-GERALD-RAMACHANDRAN <arjun@ramachandran.xyz>
```

Set those in **repo-local** Git config (not global unless the owner asks):

```sh
git config user.name "ARJUN-GERALD-RAMACHANDRAN"
git config user.email "arjun@ramachandran.xyz"
```

Confirm the values Git will actually use, including environment overrides:

```sh
git var GIT_AUTHOR_IDENT
git var GIT_COMMITTER_IDENT
env | grep -E '^GIT_(AUTHOR|COMMITTER)_'
```

`GIT_AUTHOR_*` / `GIT_COMMITTER_*` environment variables override config.
GitHub also has to have verified `arjun@ramachandran.xyz` on the account that
should appear as the author.

## Signing and pull request author

Commit **metadata** (`user.name` / `user.email`) is not the GitHub account
that authenticates a signature or opens a pull request.

- SSH commit signing in Cursor cloud agent VMs uses the hosted
  `cursor-git-ssh-keygen` key configured as `user.signingkey` in the agent
  environment. That is not an organization signing key.
- `gh auth status` in this environment reports the `cursor` GitHub account.
  Cursor's GitHub connection may also expose a personal account such as
  `arjungeraldrama`. Neither is the organization login.
- A pull request's `author` field is the authenticated GitHub identity that
  created the PR, not `user.name` in Git config.

Do not treat a matching author string as proof of organization authorship or
organization signature. Do not paste private signing keys or tokens into
issues, PRs, prompts, or repository files.

## After a commit

```sh
git show -s --format='%an <%ae>%n%cn <%ce>%n%B' HEAD
git verify-commit HEAD
```

`git verify-commit` checks the signature against the key that made it. A
verified Cursor SSH signature is still a Cursor signature.

## Easiest bot that is not a personal account

GitHub will not set a pull request `author` to an organization login. The
organization can own the repo and own a bot; the PR still shows a User or Bot.

The lowest-friction bot for this repo is **`github-actions[bot]`**, using
`.github/workflows/organization-identity-check.yml` and `GITHUB_TOKEN`. Do
not substitute a personal access token. The full click-by-click setup for a
machine user, an organization-owned GitHub App, and this Actions bot is in
[org-bot-account.md](org-bot-account.md).

After this workflow is on the default branch:

1. In the repository (or org) Actions settings, enable **Allow GitHub
   Actions to create and approve pull requests**.
2. Open
   [Actions → Organization identity check](https://github.com/ARJUN-GERALD-RAMACHANDRAN/O-BLOCK/actions/workflows/organization-identity-check.yml)
   and run **workflow_dispatch**.
3. The new PR’s `author` should be `github-actions[bot]`. Git commit
   `user.name` / `user.email` are still
   `ARJUN-GERALD-RAMACHANDRAN <arjun@ramachandran.xyz>`.

Cursor Cloud Agent pull requests keep using whatever GitHub account is
connected to Cursor (today that is a member user, not this bot). Connecting
Cursor to a machine user, or only opening PRs through this workflow, is how
those stay off a personal login.

## If the environment injects a different identity

Stop rather than bypassing signing, rewriting `main`, force-pushing, or
claiming organization authorship in PR text. Safe owner setup:

1. Use a GitHub account or machine user that is an org member (or an official
   org bot) with push and pull-request access.
2. Add and verify `arjun@ramachandran.xyz` on that account.
3. Register that account's SSH or GPG signing key with GitHub (and with the
   org, if the org requires signed commits from members).
4. Authenticate `gh` / the PR API as that same account. Then Git author,
   signer, and PR author can match.

## Hard boundaries

- Do not edit or decompile `html5game/RetroBowl.js`. The playable game is the TypeScript project in `src/game/`.
- Do not edit `html5game/RetroBowl.js` for identity work.
- Do not claim the organization authored older commits it did not make.
- Do not rewrite published history or force-push `main` to restyle old
  authors.
- Do not amend merged commits only to change author.
