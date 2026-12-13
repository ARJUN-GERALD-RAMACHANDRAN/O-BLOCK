# Make commits and pull requests from an organization bot

This is the setup for `ARJUN-GERALD-RAMACHANDRAN/O-BLOCK`. The organization
owns the repository. GitHub will not let the organization login itself be the
author of a commit or the author of a pull request. A commit author is a
name plus an email. A pull request author is a GitHub **user** or a GitHub
**App bot** (`something[bot]`). Those are three different fields, and this
guide keeps them separate on purpose.

Nothing in this file asks you to paste a token, a private key, or a recovery
code into chat, an issue, or the repository. If a step produces one of those,
put it in a password manager or in a GitHub Actions secret.

## What Cursor does today

Commenting `@cursor` on a pull request starts an interactive Cloud Agent.
That run does two different things with identity:

| Field | Who it is on an interactive `@cursor` run |
| --- | --- |
| Pull request author | The GitHub user connected to Cursor. On this repo that has been `arjungeraldrama`. |
| Commit author and committer | `Cursor Agent <cursoragent@cursor.com>`. The GitHub user for that email is `cursoragent`. |
| `Co-authored-by` trailer | The person who started the agent. Cursor's server adds this. The cloud agent does not turn it off. |

`cursoragent` is only the commit-author account. Mentioning `cursoragent`
notifies that account. It does not start an agent. Starting an agent is the
`@cursor` app mention.

There is no switch on an interactive `@cursor` run that makes the pull
request open as the organization, as a machine user, or as your own GitHub
App. Cursor staff have described that as intentional: a pull request you
start is attributed to you. Two other Cursor paths do open the pull request
as `cursor[bot]`:

- A Cursor Automation.
- A Cloud Agent started with a **service account** API key (`POST /v0/agents`
  or the current agents API, with `target.openAsCursorGithubApp` true).
  Service accounts are an Enterprise feature. `cursor[bot]` is Cursor's app,
  not an app owned by this organization.

Self-hosted workers are different again. On a machine you run, commit author
name and email are whatever `git config` is on that machine. Hosted cloud
agents ignore that and keep `Cursor Agent <cursoragent@cursor.com>`.

So "make these commits come from my org" has a real setup, and it is not a
checkbox inside this chat. You create an identity the organization owns, then
you choose which jobs use it. The next sections are that setup, in order.

## Pick the identity before you click anything

Use this table. You can do more than one. They show up as different authors.

| Goal | What to create | Pull request author | Commit author GitHub links to |
| --- | --- | --- | --- |
| A normal account that is a member of the org and is not your personal login | Machine user (Path A) | That user, if the session is signed in as that user | That user, if the commit email is verified on that user |
| A bot the org owns, shown as `name[bot]` | GitHub App (Path B) | `name[bot]` | `name[bot]`, if the commit email is the bot noreply address |
| A bot you can run today, with no new account | The workflow already in this repo (Path C) | `github-actions[bot]` | Whatever email you set in the workflow. Today that email is `arjun@ramachandran.xyz`, which links to the user who verified it, not to the organization |

Path C is the one already wired up. Path B is the one that looks like a bot
in the organization. Path A is the one that can sit in the org's people list
like any other member.

## Path A — machine user in the organization

A machine user is an extra GitHub user account that a person is responsible
for. GitHub does not have a "Create bot user" button on the organization.
You sign up for a normal account, then you invite it into the org. GitHub's
terms allow one free machine account besides your personal account. If the
organization pays per seat, this member can use a seat.

### A1. Choose the email first

The commit email decides which profile picture GitHub puts on the commit.
An email can be verified on only one GitHub account.

1. Decide the address the bot's commits should use. Example shape:
   `oblock-bot@ramachandran.xyz`. Use an inbox you control.
2. If you instead want `arjun@ramachandran.xyz` to link to the bot, remove
   that address from the account that already has it verified
   (GitHub → Settings → Emails) before you add it to the new account.
   Until you do that, commits with that email keep linking to the current
   owner of the address. That owner has been `arjungeraldrama`.
3. Do not reuse your personal login email. The bot account should be able to
   receive its own password reset and 2FA mail.

### A2. Create the account

1. Sign out of GitHub completely. Use a private window so you do not attach
   the new account to your existing session.
2. Open [https://github.com/signup](https://github.com/signup).
3. Use the bot email from A1.
4. Pick a username that is obviously a bot, for example `agr-oblock-bot`.
   Do not use `ARJUN-GERALD-RAMACHANDRAN`. That name is the organization and
   GitHub will not let a user take it.
5. Finish verification for the email.
6. Turn on two-factor authentication
   (Settings → Password and authentication).
7. Store the password, the 2FA recovery codes, and which inbox owns the
   account in a password manager. This account is a credential. Treat it
   like one.

### A3. Invite the account into the organization

1. Sign back in as the organization owner (`arjungeraldrama`).
2. Open
   [People · ARJUN-GERALD-RAMACHANDRAN](https://github.com/orgs/ARJUN-GERALD-RAMACHANDRAN/people).
3. Invite member. Enter the new username.
4. Role: Member. Owner is only needed if this account must manage billing,
   other members, or org-wide app settings. A bot that pushes code does not
   need Owner.
5. Send the invite.
6. Sign in as the machine user and accept the organization invite. Until the
   invite is accepted, the account is not a member.

### A4. Give it write access to this repository

`O-BLOCK` is a public repository. Being an org member does not by itself
mean the account can push.

1. As an org owner, open
   [O-BLOCK → Settings → Collaborators and teams](https://github.com/ARJUN-GERALD-RAMACHANDRAN/O-BLOCK/settings/access).
2. If the organization's base permission is Read, add the machine user or a
   team that contains only that user, with the **Write** role.
3. Confirm while signed in as the machine user: you can see the repository
   and the Code tab offers a push remote.

### A5. Create a token the bot will use to push

Do this signed in as the machine user. You will see the token once.

1. Settings → Developer settings → Personal access tokens → Fine-grained
   tokens → Generate new token.
2. Resource owner: `ARJUN-GERALD-RAMACHANDRAN`.
3. Repository access: Only select repositories → `O-BLOCK`.
4. Permissions:
   - Contents: Read and write
   - Pull requests: Read and write
   - Metadata: Read (GitHub requires this)
5. Expiration: 90 days, unless you have a reason to rotate sooner. Put a
   reminder in the password manager for the week before it expires.
6. Generate the token. Store it in the password manager. Do not put it in
   this repository, in `task.md`, in a pull request, or in chat.
7. Optional, for git over SSH instead of HTTPS: on a computer you control,
   run `ssh-keygen -t ed25519 -C "agr-oblock-bot"`, then add the `.pub` file
   under the machine user's Settings → SSH and GPG keys. Keep the private
   key off the repository.

### A6. Make a commit that GitHub links to the bot

On a clone where you are authenticated as the machine user (the fine-grained
token as the HTTPS password, or the SSH key):

```sh
git config user.name "agr-oblock-bot"
git config user.email "THE_EMAIL_YOU_VERIFIED_ON_THE_BOT"
git commit --allow-empty -m "test: machine user author"
git push origin HEAD:refs/heads/automation/bot-author-test
gh auth login
# choose the machine user, then:
gh pr create --base main --head automation/bot-author-test \
  --title "test: machine user author" \
  --body "Author check. Close without merging if the author is wrong."
```

Check the result with the API, not with the commit title:

```sh
git log -1 --format='%an <%ae>'
gh pr view --json author,url
```

`author.login` on the pull request must be the machine user's login. The
commit email must be the address you verified in A1. If the email is still
verified on your personal account, the commit links to you even when `git`
printed the bot's name.

Delete the test branch after you have read the result. Do not merge an empty
test pull request.

### A7. What this does **not** change about `@cursor`

After Path A, interactive `@cursor` runs still commit as `Cursor Agent` and
still open the pull request as the GitHub user connected to the Cursor
account that started the run. To make **those** pull requests open as the
machine user, the Cursor account would have to be connected to GitHub as the
machine user (Cursor → dashboard → Integrations → GitHub, signed in as the
bot). That replaces the personal connection. It does not make the commit
author stop being `cursoragent`. Hosted cloud commits stay
`Cursor Agent <cursoragent@cursor.com>`.

Use Path A for git and `gh` you run yourself, and for any automation you
point at the machine user's token. Use Path C when you want a bot without
changing the Cursor connection.

## Path B — GitHub App owned by the organization

This is the identity that shows up as a bot, for example `oblock-bot[bot]`.
The app belongs to the organization. It is not a seat in the people list.
Actions it takes with an installation token are the bot's actions.

### B1. Register the app

1. Sign in as an organization owner.
2. Open
   [GitHub Apps · ARJUN-GERALD-RAMACHANDRAN](https://github.com/organizations/ARJUN-GERALD-RAMACHANDRAN/settings/apps).
3. New GitHub App.
4. GitHub App name: `O-BLOCK Bot` (the slug becomes the mention, usually
   `o-block-bot`). The name must be unique on GitHub.
5. Homepage URL:
   `https://github.com/ARJUN-GERALD-RAMACHANDRAN/O-BLOCK`
6. Webhook: uncheck **Active**. This app does not need to receive events
   for the commit workflow below. If GitHub still requires a webhook URL,
   use the repository URL and leave the secret empty, then turn Active off
   after the app exists.
7. Repository permissions:
   - Contents: Read and write
   - Pull requests: Read and write
   - Metadata: Read
8. Leave organization permissions empty.
9. "Where can this GitHub App be installed?": Only on this account.
10. Create GitHub App.

On the app page, write down:

- the **App ID**
- the **slug** in the URL (`/apps/your-slug`)

### B2. Private key

1. On the app page, scroll to Private keys → Generate a private key.
2. GitHub downloads a `.pem` file once. Store it in the password manager or
   in a secrets store. Do not commit it. Do not paste it into chat.
3. If the file is lost, generate another key and delete the old key id on
   the app page. Old keys keep working until you delete them.

### B3. Install the app on this repository

1. On the app page, Install App.
2. Choose `ARJUN-GERALD-RAMACHANDRAN`.
3. Only select repositories → `O-BLOCK`.
4. Install. Note the installation id in the URL after install
   (`/installations/12345678`). You need it if you mint tokens by hand.

### B4. Find the bot's user id

The commit email has to use the **bot user id**, not the App ID from B1.
Those numbers are different. After the app exists:

```sh
gh api "users/YOUR-SLUG%5Bbot%5D" --jq '{login: .login, id: .id}'
```

Example: slug `o-block-bot` → request `users/o-block-bot%5Bbot%5D`.
The noreply email is:

```text
<BOT_USER_ID>+<slug>[bot]@users.noreply.github.com
```

Commit author name for that email:

```text
<slug>[bot]
```

A commit with that name and email links to the bot. A commit that only
changes `user.name` to the organization name does not.

### B5. Mint a short-lived token and open a pull request

Installation tokens expire after one hour. Prefer GitHub Actions so the
private key stays in a secret.

1. As an org owner, open the repository → Settings → Secrets and variables →
   Actions.
2. New repository secret `OBLOCK_BOT_APP_ID` = the App ID.
3. New repository secret `OBLOCK_BOT_PRIVATE_KEY` = the full PEM, including
   the BEGIN and END lines.
4. Add a workflow that checks out with that token. The official action is
   `actions/create-github-app-token`. The steps are:

```yaml
permissions:
  contents: write
  pull-requests: write

steps:
  - name: Mint the app token
    id: app-token
    uses: actions/create-github-app-token@v1
    with:
      app-id: ${{ secrets.OBLOCK_BOT_APP_ID }}
      private-key: ${{ secrets.OBLOCK_BOT_PRIVATE_KEY }}

  - name: Check out main
    uses: actions/checkout@v4
    with:
      ref: main
      token: ${{ steps.app-token.outputs.token }}

  - name: Commit as the bot and open a pull request
    env:
      GH_TOKEN: ${{ steps.app-token.outputs.token }}
      BOT_EMAIL: "BOT_USER_ID+YOUR-SLUG[bot]@users.noreply.github.com"
      BOT_NAME: "YOUR-SLUG[bot]"
    run: |
      git config user.name "$BOT_NAME"
      git config user.email "$BOT_EMAIL"
      # change a file, then:
      git add -A
      git commit -m "docs: bot author check"
      git push origin "HEAD:refs/heads/automation/app-bot-author-test"
      gh pr create --base main --head automation/app-bot-author-test \
        --title "test: org app bot author" \
        --body "Author check for the organization GitHub App."
```

5. Run the workflow with `workflow_dispatch` once you have put it on `main`.
   Do not commit the PEM into the YAML. The YAML should only reference
   `${{ secrets.OBLOCK_BOT_PRIVATE_KEY }}`.
6. On the pull request the API returns:

```sh
gh pr view --json author,commits
```

`author.login` should be `YOUR-SLUG[bot]`. The commit email should be the
noreply address from B4.

This repository already has a smaller version of this pattern in
`.github/workflows/organization-identity-check.yml`. That workflow uses the
built-in `GITHUB_TOKEN` instead of your own app, so its pull request author
is `github-actions[bot]`. Path C is that workflow. Path B is the same idea
with an app you named.

### B6. Let Cursor use this app

An interactive `@cursor` run will not pick up this app by itself. Cursor
pushes with the Cursor GitHub App installation, and it records the commit as
`Cursor Agent`. After Path B exists, the jobs that run **as your app** are
the workflows you wrote in B5, and any script you run locally with an
installation token.

When you want the next cloud-agent change to be merged from the bot instead
of from `cursoragent`, say so in the `@cursor` request and point at this
file. The agent can add a workflow run. It cannot change the author of the
commit it is making in that same hosted session.

## Path C — `github-actions[bot]`, already in this repo

Use this when you want a bot pull request this week and you do not want a
new account yet.

1. Open the repository on GitHub → Settings → Actions → General.
2. Under "Workflow permissions", allow GitHub Actions to create and approve
   pull requests. Save. If this box is off, the workflow can push a branch
   and then fail on `gh pr create`.
3. Open
   [Actions → Organization identity check](https://github.com/ARJUN-GERALD-RAMACHANDRAN/O-BLOCK/actions/workflows/organization-identity-check.yml).
4. Run workflow → branch `main` → Run workflow.
5. When the run finishes, open the pull request it created.

What you should see:

- Pull request author: `github-actions[bot]`
- Commit `user.name`: `ARJUN-GERALD-RAMACHANDRAN`
- Commit `user.email`: `arjun@ramachandran.xyz`

The email still links to the GitHub account that has verified
`arjun@ramachandran.xyz`. The organization name in `user.name` is a label.
It does not make the organization the author. To make the commit link to a
bot, change those two `git config` lines in the workflow to the bot noreply
address from Path B4, in a pull request, after the app exists.

The workflow is `workflow_dispatch` only. It does not commit on every push.

## How to tell which setup you actually got

Run this on the commit you care about and on the pull request. Trust the
output over the text in the pull request body.

```sh
git show -s --format='author: %an <%ae>%ncommitter: %cn <%ce>' HEAD
gh pr view --json number,author,url --jq '{number, author: .author.login, url}'
```

Read it this way:

- `author.login` is `arjungeraldrama`: an interactive Cursor run, or you
  opened the pull request yourself.
- `author.login` is `cursor[bot]`: a Cursor Automation or a service-account
  API run.
- `author.login` is `github-actions[bot]`: Path C.
- `author.login` ends in `[bot]` and is the slug you created: Path B.
- `author.login` is the machine user's username: Path A, and the `gh` or
  Cursor session was that user.
- `author.login` is `ARJUN-GERALD-RAMACHANDRAN`: this did not happen.
  GitHub does not return an organization there. If a screen shows the org
  name, you are looking at the repository owner, not the pull request author.
- Commit email `cursoragent@cursor.com`: a hosted Cursor cloud agent wrote
  the commit. That stays true even when the pull request author is you.
- Commit email is your verified personal email: GitHub shows your profile
  on the commit, even if `user.name` is the organization name.

## Order to do this

1. Refresh the repository contributors list (see the note below) so you are
   looking at current data.
2. Run Path C once, so you have seen `github-actions[bot]` on a pull request
   in this repo. Enable the Actions setting in C1 first.
3. If that bot is enough, stop. You do not need a new account.
4. If you want the bot's name to be yours, do Path B, then change the
   workflow email to the bot noreply address.
5. If you want a member of the organization who can sign in to the website,
   do Path A. Skip Path A if a `[bot]` user is what you wanted. A machine
   user is a person-shaped account, not a bot badge.
6. Leave the Cursor GitHub connection on your personal account unless you
   have decided that every interactive `@cursor` pull request should open as
   the machine user.

## The contributors list in your screenshot

The contributors box on the repository front page is GitHub's graph for the
default branch. After the history rewrite, that graph no longer includes the
account from the screenshot. A refresh of
[the repository](https://github.com/ARJUN-GERALD-RAMACHANDRAN/O-BLOCK)
shows `arjungeraldrama`, `Copilot`, and `cursoragent`.

`Copilot` is still there because older commits on `main` contain
`Co-authored-by: copilot-swe-agent[bot]`. That trailer is why the Copilot
profile is in the graph. Removing it means rewriting those commits again.

`cursoragent` is in the graph because hosted Cursor commits use
`cursoragent@cursor.com`. Path A, B, or C does not remove those existing
commits. New commits come from the bot only when that bot's email is the one
in `git config` for that commit.

The `@` mention menu is a separate list. GitHub keeps suggesting an account
after someone writes `@` plus the login in a comment, and after commits by
that account still exist on a closed pull request. Closed pull request #24
still points at the pre-rewrite history, and GitHub does not let that pull
request be reopened or deleted from here. New comments that spell the login
without `@` do not add a new mention. The contributors graph and the mention
menu are not the same list.
